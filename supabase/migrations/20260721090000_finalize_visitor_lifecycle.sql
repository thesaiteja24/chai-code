create or replace function public.expire_visitor_requests()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expired_count integer;
begin
  update public.visitor_requests request
  set status = 'expired', updated_at = now()
  where request.status in ('pending', 'approved')
    and request.valid_until is not null
    and request.valid_until < now()
    and not exists (
      select 1
      from public.visit_entries entry
      where entry.visitor_request_id = request.id
    )
    and exists (
      select 1
      from public.society_memberships membership
      where membership.user_id = auth.uid()
        and membership.society_id = request.society_id
        and membership.status = 'active'
    );

  get diagnostics v_expired_count = row_count;
  return v_expired_count;
end;
$$;

revoke all on function public.expire_visitor_requests() from public;
grant execute on function public.expire_visitor_requests() to authenticated;

create or replace function public.create_preapproved_visit(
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
    v_society_id, trim(p_visitor_name), nullif(trim(p_visitor_phone), ''),
    nullif(trim(p_vehicle_number), ''), p_visitor_type, nullif(trim(p_company_name), '')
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

create or replace function public.increment_resident_visitor_use_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.resident_visitors (
    membership_id, flat_id, full_name, phone, visitor_type, company_name,
    vehicle_number, purpose, security_notes, guest_count, use_count, last_used_at
  )
  select
    case when request.request_source = 'guard_request' then request.decided_by else request.requested_by end,
    request.destination_flat_id,
    visitor.full_name,
    visitor.phone,
    visitor.visitor_type,
    visitor.company_name,
    visitor.vehicle_number,
    request.purpose,
    request.security_notes,
    request.guest_count,
    1,
    new.entered_at
  from public.visitor_requests request
  join public.visitors visitor on visitor.id = request.visitor_id
  where request.id = new.visitor_request_id
    and case when request.request_source = 'guard_request' then request.decided_by else request.requested_by end is not null
  on conflict (membership_id, flat_id, full_name, visitor_type) do update set
    phone = excluded.phone,
    company_name = excluded.company_name,
    vehicle_number = excluded.vehicle_number,
    purpose = excluded.purpose,
    security_notes = excluded.security_notes,
    guest_count = excluded.guest_count,
    use_count = public.resident_visitors.use_count + 1,
    last_used_at = excluded.last_used_at,
    updated_at = now();

  return new;
end;
$$;

update public.resident_visitors profile
set use_count = (
  select count(*)
  from public.visit_entries entry
  join public.visitor_requests request on request.id = entry.visitor_request_id
  join public.visitors visitor on visitor.id = request.visitor_id
  where profile.membership_id = case when request.request_source = 'guard_request' then request.decided_by else request.requested_by end
    and profile.flat_id = request.destination_flat_id
    and profile.full_name = visitor.full_name
    and profile.visitor_type = visitor.visitor_type
),
last_used_at = coalesce((
  select max(entry.entered_at)
  from public.visit_entries entry
  join public.visitor_requests request on request.id = entry.visitor_request_id
  join public.visitors visitor on visitor.id = request.visitor_id
  where profile.membership_id = case when request.request_source = 'guard_request' then request.decided_by else request.requested_by end
    and profile.flat_id = request.destination_flat_id
    and profile.full_name = visitor.full_name
    and profile.visitor_type = visitor.visitor_type
), profile.last_used_at),
updated_at = now();
