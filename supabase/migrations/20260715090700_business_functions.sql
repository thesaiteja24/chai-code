create or replace function public.approve_visitor_request(
  p_request_id uuid,
  p_note text default null
)
returns public.visitor_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.visitor_requests;
  v_membership_id uuid;
begin
  select sm.id into v_membership_id
  from public.visitor_requests vr
  join public.flat_members fm on fm.flat_id = vr.destination_flat_id
  join public.society_memberships sm on sm.id = fm.membership_id
  where vr.id = p_request_id
    and sm.user_id = auth.uid()
    and sm.society_id = vr.society_id
    and sm.status = 'active'
    and fm.can_approve_visitors = true
    and (fm.move_in_date is null or fm.move_in_date <= current_date)
    and (fm.move_out_date is null or fm.move_out_date >= current_date)
  limit 1;

  if v_membership_id is null then
    raise exception 'Request not found or approval not allowed';
  end if;

  update public.visitor_requests
  set status = 'approved',
      decided_by = v_membership_id,
      decided_at = now(),
      rejection_reason = null,
      updated_at = now()
  where id = p_request_id
    and status = 'pending'
    and (valid_until is null or valid_until >= now())
  returning * into v_request;

  if v_request.id is null then
    raise exception 'Request is no longer pending';
  end if;

  insert into public.visitor_request_responses (
    visitor_request_id,
    responded_by,
    decision,
    note
  ) values (
    p_request_id,
    v_membership_id,
    'approved',
    p_note
  );

  insert into public.audit_logs (
    society_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    new_data
  ) values (
    v_request.society_id,
    v_membership_id,
    'visitor.approved',
    'visitor_request',
    v_request.id,
    to_jsonb(v_request)
  );

  return v_request;
end;
$$;

create or replace function public.reject_visitor_request(
  p_request_id uuid,
  p_reason text default null
)
returns public.visitor_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.visitor_requests;
  v_membership_id uuid;
begin
  select sm.id into v_membership_id
  from public.visitor_requests vr
  join public.flat_members fm on fm.flat_id = vr.destination_flat_id
  join public.society_memberships sm on sm.id = fm.membership_id
  where vr.id = p_request_id
    and sm.user_id = auth.uid()
    and sm.society_id = vr.society_id
    and sm.status = 'active'
    and fm.can_approve_visitors = true
    and (fm.move_in_date is null or fm.move_in_date <= current_date)
    and (fm.move_out_date is null or fm.move_out_date >= current_date)
  limit 1;

  if v_membership_id is null then
    raise exception 'Request not found or rejection not allowed';
  end if;

  update public.visitor_requests
  set status = 'rejected',
      decided_by = v_membership_id,
      decided_at = now(),
      rejection_reason = p_reason,
      updated_at = now()
  where id = p_request_id
    and status = 'pending'
    and (valid_until is null or valid_until >= now())
  returning * into v_request;

  if v_request.id is null then
    raise exception 'Request is no longer pending';
  end if;

  insert into public.visitor_request_responses (
    visitor_request_id,
    responded_by,
    decision,
    note
  ) values (
    p_request_id,
    v_membership_id,
    'rejected',
    p_reason
  );

  insert into public.audit_logs (
    society_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    new_data
  ) values (
    v_request.society_id,
    v_membership_id,
    'visitor.rejected',
    'visitor_request',
    v_request.id,
    to_jsonb(v_request)
  );

  return v_request;
end;
$$;

create or replace function public.create_preapproved_visit(
  p_flat_id uuid,
  p_visitor_name text,
  p_visitor_phone text default null,
  p_visitor_type public.visitor_type default 'guest',
  p_valid_from timestamptz default now(),
  p_valid_until timestamptz default null,
  p_purpose text default null,
  p_vehicle_number text default null,
  p_company_name text default null
)
returns public.visitor_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.visitor_requests;
  v_visitor_id uuid;
  v_membership_id uuid;
  v_society_id uuid;
begin
  if p_visitor_name is null or length(trim(p_visitor_name)) = 0 then
    raise exception 'Visitor name is required';
  end if;

  if p_valid_until is not null and p_valid_until <= p_valid_from then
    raise exception 'Visit validity window is invalid';
  end if;

  select sm.id, sm.society_id into v_membership_id, v_society_id
  from public.society_memberships sm
  join public.flat_members fm on fm.membership_id = sm.id
  where sm.user_id = auth.uid()
    and sm.status = 'active'
    and fm.flat_id = p_flat_id
    and fm.can_approve_visitors = true
    and (fm.move_in_date is null or fm.move_in_date <= current_date)
    and (fm.move_out_date is null or fm.move_out_date >= current_date)
  limit 1;

  if v_membership_id is null then
    raise exception 'Pre-approval not allowed for this flat';
  end if;

  insert into public.visitors (
    society_id,
    full_name,
    phone,
    vehicle_number,
    visitor_type,
    company_name
  ) values (
    v_society_id,
    trim(p_visitor_name),
    p_visitor_phone,
    p_vehicle_number,
    p_visitor_type,
    p_company_name
  )
  returning id into v_visitor_id;

  insert into public.visitor_requests (
    society_id,
    visitor_id,
    destination_flat_id,
    requested_by,
    request_source,
    status,
    purpose,
    valid_from,
    valid_until,
    decided_by,
    decided_at
  ) values (
    v_society_id,
    v_visitor_id,
    p_flat_id,
    v_membership_id,
    'resident_preapproval',
    'approved',
    p_purpose,
    p_valid_from,
    p_valid_until,
    v_membership_id,
    now()
  )
  returning * into v_request;

  insert into public.visitor_request_responses (
    visitor_request_id,
    responded_by,
    decision,
    note
  ) values (
    v_request.id,
    v_membership_id,
    'approved',
    'Pre-approved by resident'
  );

  insert into public.audit_logs (
    society_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    new_data
  ) values (
    v_request.society_id,
    v_membership_id,
    'visitor.preapproved',
    'visitor_request',
    v_request.id,
    to_jsonb(v_request)
  );

  return v_request;
end;
$$;

create or replace function public.create_guard_visitor_request(
  p_flat_id uuid,
  p_visitor_name text,
  p_visitor_phone text default null,
  p_visitor_type public.visitor_type default 'guest',
  p_purpose text default null,
  p_vehicle_number text default null,
  p_company_name text default null,
  p_expected_arrival_at timestamptz default now(),
  p_valid_until timestamptz default null
)
returns public.visitor_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.visitor_requests;
  v_visitor_id uuid;
  v_membership_id uuid;
  v_society_id uuid;
begin
  if p_visitor_name is null or length(trim(p_visitor_name)) = 0 then
    raise exception 'Visitor name is required';
  end if;

  if p_expected_arrival_at is null then
    p_expected_arrival_at := now();
  end if;

  select sm.id, sm.society_id into v_membership_id, v_society_id
  from public.society_memberships sm
  join public.flats f on f.society_id = sm.society_id
  where sm.user_id = auth.uid()
    and f.id = p_flat_id
    and sm.status = 'active'
    and sm.role in ('guard', 'admin')
  limit 1;

  if v_membership_id is null then
    raise exception 'Visitor request creation not allowed';
  end if;

  if not exists (
    select 1
    from public.flats f
    where f.id = p_flat_id
      and f.society_id = v_society_id
  ) then
    raise exception 'Destination flat not found';
  end if;

  if p_valid_until is not null and p_valid_until <= p_expected_arrival_at then
    raise exception 'Visit validity window is invalid';
  end if;

  insert into public.visitors (
    society_id,
    full_name,
    phone,
    vehicle_number,
    visitor_type,
    company_name
  ) values (
    v_society_id,
    trim(p_visitor_name),
    p_visitor_phone,
    p_vehicle_number,
    p_visitor_type,
    p_company_name
  )
  returning id into v_visitor_id;

  insert into public.visitor_requests (
    society_id,
    visitor_id,
    destination_flat_id,
    requested_by,
    request_source,
    status,
    purpose,
    expected_arrival_at,
    valid_from,
    valid_until
  ) values (
    v_society_id,
    v_visitor_id,
    p_flat_id,
    v_membership_id,
    'guard_request',
    'pending',
    p_purpose,
    p_expected_arrival_at,
    p_expected_arrival_at,
    p_valid_until
  )
  returning * into v_request;

  insert into public.notifications (
    society_id,
    user_id,
    title,
    body,
    notification_type,
    data,
    entity_type,
    entity_id
  )
  select
    v_society_id,
    sm.user_id,
    'Visitor approval needed',
    trim(p_visitor_name) || ' is waiting at the gate',
    'visitor_request',
    jsonb_build_object('visitorRequestId', v_request.id, 'screen', 'visitor-request'),
    'visitor_request',
    v_request.id
  from public.flat_members fm
  join public.society_memberships sm on sm.id = fm.membership_id
  where fm.flat_id = p_flat_id
    and fm.can_approve_visitors = true
    and sm.status = 'active'
    and (fm.move_in_date is null or fm.move_in_date <= current_date)
    and (fm.move_out_date is null or fm.move_out_date >= current_date);

  insert into public.audit_logs (
    society_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    new_data
  ) values (
    v_request.society_id,
    v_membership_id,
    'visitor.requested',
    'visitor_request',
    v_request.id,
    to_jsonb(v_request)
  );

  return v_request;
end;
$$;

create or replace function public.mark_visitor_entry(
  p_request_id uuid,
  p_gate_id uuid default null,
  p_notes text default null
)
returns public.visit_entries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.visitor_requests;
  v_entry public.visit_entries;
  v_membership_id uuid;
begin
  select * into v_request
  from public.visitor_requests
  where id = p_request_id
    and status = 'approved'
    and valid_from <= now()
    and (valid_until is null or valid_until >= now());

  if v_request.id is null then
    raise exception 'Valid approved request not found';
  end if;

  select sm.id into v_membership_id
  from public.society_memberships sm
  where sm.user_id = auth.uid()
    and sm.society_id = v_request.society_id
    and sm.status = 'active'
    and sm.role in ('guard', 'admin')
  limit 1;

  if v_membership_id is null then
    raise exception 'Entry marking not allowed';
  end if;

  if p_gate_id is not null and not exists (
    select 1
    from public.gates g
    where g.id = p_gate_id
      and g.society_id = v_request.society_id
      and g.is_active = true
  ) then
    raise exception 'Invalid gate';
  end if;

  insert into public.visit_entries (
    society_id,
    visitor_request_id,
    visitor_id,
    flat_id,
    entry_gate_id,
    entered_by,
    entry_method,
    notes
  ) values (
    v_request.society_id,
    v_request.id,
    v_request.visitor_id,
    v_request.destination_flat_id,
    p_gate_id,
    v_membership_id,
    case
      when v_request.request_source = 'resident_preapproval' then 'preapproved'
      else 'approved_request'
    end,
    p_notes
  )
  returning * into v_entry;

  insert into public.audit_logs (
    society_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    new_data
  ) values (
    v_entry.society_id,
    v_membership_id,
    'visitor.entered',
    'visit_entry',
    v_entry.id,
    to_jsonb(v_entry)
  );

  return v_entry;
end;
$$;

create or replace function public.mark_visitor_exit(
  p_entry_id uuid,
  p_gate_id uuid default null
)
returns public.visit_entries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_entry public.visit_entries;
  v_membership_id uuid;
begin
  select * into v_entry
  from public.visit_entries
  where id = p_entry_id
    and exited_at is null;

  if v_entry.id is null then
    raise exception 'Active visit not found';
  end if;

  select sm.id into v_membership_id
  from public.society_memberships sm
  where sm.user_id = auth.uid()
    and sm.society_id = v_entry.society_id
    and sm.status = 'active'
    and sm.role in ('guard', 'admin')
  limit 1;

  if v_membership_id is null then
    raise exception 'Exit marking not allowed';
  end if;

  if p_gate_id is not null and not exists (
    select 1
    from public.gates g
    where g.id = p_gate_id
      and g.society_id = v_entry.society_id
      and g.is_active = true
  ) then
    raise exception 'Invalid gate';
  end if;

  update public.visit_entries
  set exited_by = v_membership_id,
      exit_gate_id = p_gate_id,
      exited_at = now()
  where id = p_entry_id
    and exited_at is null
  returning * into v_entry;

  if v_entry.id is null then
    raise exception 'Active visit not found';
  end if;

  insert into public.audit_logs (
    society_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    new_data
  ) values (
    v_entry.society_id,
    v_membership_id,
    'visitor.exited',
    'visit_entry',
    v_entry.id,
    to_jsonb(v_entry)
  );

  return v_entry;
end;
$$;

create or replace function public.cast_poll_vote(
  p_poll_id uuid,
  p_option_id uuid
)
returns public.poll_votes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_vote public.poll_votes;
begin
  insert into public.poll_votes (poll_id, option_id, user_id)
  select p_poll_id, p_option_id, auth.uid()
  where exists (
    select 1
    from public.polls p
    where p.id = p_poll_id
      and public.is_member_of_society(p.society_id)
      and p.is_active = true
      and (p.closes_at is null or p.closes_at > now())
  )
  and exists (
    select 1
    from public.poll_options po
    where po.id = p_option_id
      and po.poll_id = p_poll_id
  )
  on conflict (poll_id, user_id)
  do update set option_id = excluded.option_id, created_at = now()
  returning * into v_vote;

  if v_vote.id is null then
    raise exception 'Poll is unavailable';
  end if;

  return v_vote;
end;
$$;

create or replace function public.book_amenity_slot(
  p_slot_id uuid,
  p_booking_date date,
  p_flat_id uuid,
  p_attendee_count int default 1
)
returns public.amenity_bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.amenity_bookings;
  v_membership_id uuid;
  v_amenity_id uuid;
  v_society_id uuid;
begin
  if p_booking_date < current_date then
    raise exception 'Past dates cannot be booked';
  end if;

  if p_attendee_count <= 0 then
    raise exception 'Attendee count must be positive';
  end if;

  select sm.id, sm.society_id into v_membership_id, v_society_id
  from public.society_memberships sm
  join public.flat_members fm on fm.membership_id = sm.id
  where sm.user_id = auth.uid()
    and sm.status = 'active'
    and fm.flat_id = p_flat_id
    and fm.can_book_amenities = true
    and (fm.move_in_date is null or fm.move_in_date <= current_date)
    and (fm.move_out_date is null or fm.move_out_date >= current_date)
  limit 1;

  if v_membership_id is null then
    raise exception 'Amenity booking not allowed';
  end if;

  select a.id, a.society_id into v_amenity_id, v_society_id
  from public.amenity_slots s
  join public.amenities a on a.id = s.amenity_id
  where s.id = p_slot_id
    and s.is_active = true
    and a.is_active = true
    and a.society_id = v_society_id
    and s.day_of_week = extract(dow from p_booking_date)::int
    and (a.capacity is null or p_attendee_count <= a.capacity);

  if v_amenity_id is null then
    raise exception 'Amenity slot not found or capacity exceeded';
  end if;

  insert into public.amenity_bookings (
    society_id,
    amenity_id,
    slot_id,
    booking_date,
    booked_by,
    flat_id,
    attendee_count
  ) values (
    v_society_id,
    v_amenity_id,
    p_slot_id,
    p_booking_date,
    v_membership_id,
    p_flat_id,
    p_attendee_count
  )
  returning * into v_booking;

  insert into public.audit_logs (
    society_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    new_data
  ) values (
    v_booking.society_id,
    v_membership_id,
    'amenity.booked',
    'amenity_booking',
    v_booking.id,
    to_jsonb(v_booking)
  );

  return v_booking;
exception
  when unique_violation then
    raise exception 'This amenity slot has already been booked';
end;
$$;

create or replace function public.mark_notification_read(p_notification_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.notifications
  set read_at = coalesce(read_at, now())
  where id = p_notification_id
    and user_id = auth.uid()
$$;

create or replace function public.initialize_maintenance_payment(p_due_id uuid)
returns public.payments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_due public.maintenance_dues;
  v_payment public.payments;
begin
  select * into v_due
  from public.maintenance_dues
  where id = p_due_id
    and public.can_access_flat(flat_id)
    and status in ('unpaid', 'overdue');

  if v_due.id is null then
    raise exception 'Maintenance due not found';
  end if;

  insert into public.payments (
    society_id,
    flat_id,
    user_id,
    payment_type,
    reference_type,
    reference_id,
    amount,
    currency,
    provider,
    status
  ) values (
    v_due.society_id,
    v_due.flat_id,
    auth.uid(),
    'maintenance',
    'maintenance_due',
    v_due.id,
    v_due.amount,
    'INR',
    'mock',
    'created'
  )
  returning * into v_payment;

  return v_payment;
exception
  when unique_violation then
    raise exception 'A payment already exists for this due';
end;
$$;
