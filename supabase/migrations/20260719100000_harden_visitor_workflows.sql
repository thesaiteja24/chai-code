create index visitor_requests_guard_queue_idx
  on public.visitor_requests(society_id, status, valid_from, valid_until, created_at desc);

create index visitors_society_phone_idx
  on public.visitors(society_id, phone)
  where phone is not null;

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

  if p_valid_from is null then
    p_valid_from := now();
  end if;

  p_valid_until := coalesce(p_valid_until, p_valid_from + interval '4 hours');

  if p_valid_until <= p_valid_from then
    raise exception 'Visit validity window is invalid';
  end if;

  select membership.id, membership.society_id into v_membership_id, v_society_id
  from public.society_memberships membership
  join public.flat_members flat_member on flat_member.membership_id = membership.id
  where membership.user_id = auth.uid()
    and membership.status = 'active'
    and flat_member.flat_id = p_flat_id
    and flat_member.can_approve_visitors = true
    and (flat_member.move_in_date is null or flat_member.move_in_date <= current_date)
    and (flat_member.move_out_date is null or flat_member.move_out_date >= current_date)
  limit 1;

  if v_membership_id is null then
    raise exception 'Pre-approval not allowed for this flat';
  end if;

  insert into public.visitors (
    society_id, full_name, phone, vehicle_number, visitor_type, company_name
  ) values (
    v_society_id,
    trim(p_visitor_name),
    nullif(trim(p_visitor_phone), ''),
    nullif(trim(p_vehicle_number), ''),
    p_visitor_type,
    nullif(trim(p_company_name), '')
  ) returning id into v_visitor_id;

  insert into public.visitor_requests (
    society_id, visitor_id, destination_flat_id, requested_by, request_source,
    status, purpose, expected_arrival_at, valid_from, valid_until, decided_by, decided_at
  ) values (
    v_society_id,
    v_visitor_id,
    p_flat_id,
    v_membership_id,
    'resident_preapproval',
    'approved',
    nullif(trim(p_purpose), ''),
    p_valid_from,
    p_valid_from,
    p_valid_until,
    v_membership_id,
    now()
  ) returning * into v_request;

  insert into public.visitor_request_responses (
    visitor_request_id, responded_by, decision, note
  ) values (
    v_request.id, v_membership_id, 'approved', 'Pre-approved by resident'
  );

  insert into public.audit_logs (
    society_id, actor_id, action, entity_type, entity_id, new_data
  ) values (
    v_request.society_id, v_membership_id, 'visitor.preapproved', 'visitor_request', v_request.id, to_jsonb(v_request)
  );

  return v_request;
end;
$$;

create or replace function public.cancel_visitor_request(p_request_id uuid)
returns public.visitor_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.visitor_requests;
  v_membership_id uuid;
begin
  select membership.id into v_membership_id
  from public.society_memberships membership
  join public.visitor_requests request on request.requested_by = membership.id
  where request.id = p_request_id
    and request.request_source = 'resident_preapproval'
    and request.status = 'approved'
    and membership.user_id = auth.uid()
    and membership.status = 'active'
  limit 1;

  if v_membership_id is null then
    raise exception 'Visitor pass cannot be cancelled';
  end if;

  if exists (select 1 from public.visit_entries where visitor_request_id = p_request_id) then
    raise exception 'Visitor has already entered';
  end if;

  update public.visitor_requests
  set status = 'cancelled', updated_at = now()
  where id = p_request_id
    and status = 'approved'
  returning * into v_request;

  if v_request.id is null then
    raise exception 'Visitor pass cannot be cancelled';
  end if;

  insert into public.audit_logs (
    society_id, actor_id, action, entity_type, entity_id, new_data
  ) values (
    v_request.society_id, v_membership_id, 'visitor.cancelled', 'visitor_request', v_request.id, to_jsonb(v_request)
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

  if exists (select 1 from public.visit_entries where visitor_request_id = p_request_id) then
    raise exception 'Visitor has already entered on this pass';
  end if;

  select id into v_membership_id
  from public.society_memberships
  where user_id = auth.uid()
    and society_id = v_request.society_id
    and status = 'active'
    and public.can_manage_gate(society_id)
  limit 1;

  if v_membership_id is null then
    raise exception 'Entry marking not allowed';
  end if;

  if p_gate_id is not null and not exists (
    select 1 from public.gates
    where id = p_gate_id and society_id = v_request.society_id and is_active = true
  ) then
    raise exception 'Invalid gate';
  end if;

  insert into public.visit_entries (
    society_id, visitor_request_id, visitor_id, flat_id, entry_gate_id, entered_by, entry_method, notes
  ) values (
    v_request.society_id,
    v_request.id,
    v_request.visitor_id,
    v_request.destination_flat_id,
    p_gate_id,
    v_membership_id,
    case when v_request.request_source = 'resident_preapproval' then 'preapproved' else 'approved_request' end,
    nullif(trim(p_notes), '')
  ) returning * into v_entry;

  insert into public.audit_logs (
    society_id, actor_id, action, entity_type, entity_id, new_data
  ) values (
    v_entry.society_id, v_membership_id, 'visitor.entered', 'visit_entry', v_entry.id, to_jsonb(v_entry)
  );

  return v_entry;
end;
$$;

revoke all on function public.cancel_visitor_request(uuid) from public;
grant execute on function public.cancel_visitor_request(uuid) to authenticated;
