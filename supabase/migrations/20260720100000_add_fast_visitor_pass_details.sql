alter table public.visitor_requests
  add column if not exists security_notes text;

drop function if exists public.create_preapproved_visit(
  uuid, text, text, public.visitor_type, timestamptz, timestamptz, text, text, text, integer
);

create function public.create_preapproved_visit(
  p_flat_id uuid,
  p_visitor_name text,
  p_visitor_phone text default null,
  p_visitor_type public.visitor_type default 'guest',
  p_valid_from timestamptz default now(),
  p_valid_until timestamptz default null,
  p_purpose text default null,
  p_vehicle_number text default null,
  p_company_name text default null,
  p_guest_count integer default 1,
  p_expected_arrival_at timestamptz default null,
  p_security_notes text default null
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

  if p_guest_count is null or p_guest_count < 1 or p_guest_count > 50 then
    raise exception 'Guest count must be between 1 and 50';
  end if;

  p_valid_from := coalesce(p_valid_from, now());
  p_valid_until := coalesce(p_valid_until, p_valid_from + interval '1 day');
  p_expected_arrival_at := coalesce(p_expected_arrival_at, p_valid_from);

  if p_valid_until <= p_valid_from then
    raise exception 'Visit validity window is invalid';
  end if;

  if p_expected_arrival_at < p_valid_from or p_expected_arrival_at > p_valid_until then
    raise exception 'Expected arrival must be within the validity window';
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

  insert into public.visitors (society_id, full_name, phone, vehicle_number, visitor_type, company_name)
  values (
    v_society_id,
    trim(p_visitor_name),
    nullif(trim(p_visitor_phone), ''),
    nullif(trim(p_vehicle_number), ''),
    p_visitor_type,
    nullif(trim(p_company_name), '')
  ) returning id into v_visitor_id;

  insert into public.visitor_requests (
    society_id, visitor_id, destination_flat_id, requested_by, request_source, status,
    purpose, security_notes, expected_arrival_at, valid_from, valid_until, decided_by, decided_at, guest_count
  ) values (
    v_society_id, v_visitor_id, p_flat_id, v_membership_id, 'resident_preapproval', 'approved',
    nullif(trim(p_purpose), ''), nullif(trim(p_security_notes), ''), p_expected_arrival_at,
    p_valid_from, p_valid_until, v_membership_id, now(), p_guest_count
  ) returning * into v_request;

  insert into public.visitor_request_responses (visitor_request_id, responded_by, decision, note)
  values (v_request.id, v_membership_id, 'approved', 'Pre-approved by resident');

  insert into public.audit_logs (society_id, actor_id, action, entity_type, entity_id, new_data)
  values (v_request.society_id, v_membership_id, 'visitor.preapproved', 'visitor_request', v_request.id, to_jsonb(v_request));

  return v_request;
end;
$$;

drop function if exists public.create_guard_visitor_request(
  uuid, text, text, public.visitor_type, text, text, text, timestamptz, timestamptz
);

create function public.create_guard_visitor_request(
  p_flat_id uuid,
  p_visitor_name text,
  p_visitor_phone text default null,
  p_visitor_type public.visitor_type default 'guest',
  p_purpose text default null,
  p_vehicle_number text default null,
  p_company_name text default null,
  p_expected_arrival_at timestamptz default now(),
  p_valid_until timestamptz default null,
  p_security_notes text default null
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

  p_expected_arrival_at := coalesce(p_expected_arrival_at, now());

  select membership.id, membership.society_id into v_membership_id, v_society_id
  from public.society_memberships membership
  join public.flats flat on flat.society_id = membership.society_id
  where membership.user_id = auth.uid()
    and flat.id = p_flat_id
    and membership.status = 'active'
    and public.can_manage_gate(membership.society_id)
  limit 1;

  if v_membership_id is null then
    raise exception 'Visitor request creation not allowed';
  end if;

  if p_valid_until is not null and p_valid_until <= p_expected_arrival_at then
    raise exception 'Visit validity window is invalid';
  end if;

  insert into public.visitors (society_id, full_name, phone, vehicle_number, visitor_type, company_name)
  values (
    v_society_id, trim(p_visitor_name), nullif(trim(p_visitor_phone), ''),
    nullif(trim(p_vehicle_number), ''), p_visitor_type, nullif(trim(p_company_name), '')
  ) returning id into v_visitor_id;

  insert into public.visitor_requests (
    society_id, visitor_id, destination_flat_id, requested_by, request_source,
    status, purpose, security_notes, expected_arrival_at, valid_from, valid_until
  ) values (
    v_society_id, v_visitor_id, p_flat_id, v_membership_id, 'guard_request',
    'pending', nullif(trim(p_purpose), ''), nullif(trim(p_security_notes), ''),
    p_expected_arrival_at, p_expected_arrival_at, p_valid_until
  ) returning * into v_request;

  insert into public.notifications (
    society_id, user_id, title, body, notification_type, data, entity_type, entity_id
  )
  select
    v_society_id, membership.user_id, 'Visitor approval needed',
    trim(p_visitor_name) || ' is waiting at the gate', 'visitor_request',
    jsonb_build_object('visitorRequestId', v_request.id, 'screen', 'visitor-request'),
    'visitor_request', v_request.id
  from public.flat_members flat_member
  join public.society_memberships membership on membership.id = flat_member.membership_id
  where flat_member.flat_id = p_flat_id
    and flat_member.can_approve_visitors = true
    and membership.status = 'active'
    and (flat_member.move_in_date is null or flat_member.move_in_date <= current_date)
    and (flat_member.move_out_date is null or flat_member.move_out_date >= current_date);

  insert into public.audit_logs (society_id, actor_id, action, entity_type, entity_id, new_data)
  values (v_request.society_id, v_membership_id, 'visitor.requested', 'visitor_request', v_request.id, to_jsonb(v_request));

  return v_request;
end;
$$;

revoke all on function public.create_preapproved_visit(
  uuid, text, text, public.visitor_type, timestamptz, timestamptz, text, text, text, integer, timestamptz, text
) from public;
grant execute on function public.create_preapproved_visit(
  uuid, text, text, public.visitor_type, timestamptz, timestamptz, text, text, text, integer, timestamptz, text
) to authenticated;

revoke all on function public.create_guard_visitor_request(
  uuid, text, text, public.visitor_type, text, text, text, timestamptz, timestamptz, text
) from public;
grant execute on function public.create_guard_visitor_request(
  uuid, text, text, public.visitor_type, text, text, text, timestamptz, timestamptz, text
) to authenticated;
