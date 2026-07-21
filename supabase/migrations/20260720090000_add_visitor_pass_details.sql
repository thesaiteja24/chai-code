alter type public.visitor_type add value if not exists 'other';

alter table public.visitor_requests
  add column if not exists guest_count integer not null default 1
    check (guest_count > 0 and guest_count <= 50),
  add column if not exists pass_token uuid not null default public.uuid_v7();

create unique index if not exists visitor_requests_pass_token_idx
  on public.visitor_requests(pass_token);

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
  p_guest_count integer default 1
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
  limit 1;

  if v_membership_id is null then
    raise exception 'Pre-approval not allowed for this flat';
  end if;

  insert into public.visitors (society_id, full_name, phone, vehicle_number, visitor_type, company_name)
  values (v_society_id, trim(p_visitor_name), nullif(trim(p_visitor_phone), ''), nullif(trim(p_vehicle_number), ''), p_visitor_type, nullif(trim(p_company_name), ''))
  returning id into v_visitor_id;

  insert into public.visitor_requests (
    society_id, visitor_id, destination_flat_id, requested_by, request_source, status,
    purpose, expected_arrival_at, valid_from, valid_until, decided_by, decided_at, guest_count
  ) values (
    v_society_id, v_visitor_id, p_flat_id, v_membership_id, 'resident_preapproval', 'approved',
    nullif(trim(p_purpose), ''), p_valid_from, p_valid_from, p_valid_until, v_membership_id, now(), p_guest_count
  ) returning * into v_request;

  return v_request;
end;
$$;

create or replace function public.verify_visitor_pass(p_pass_token uuid)
returns public.visitor_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.visitor_requests;
begin
  select request.* into v_request
  from public.visitor_requests request
  where request.pass_token = p_pass_token
    and request.status = 'approved'
    and request.valid_from <= now()
    and request.valid_until >= now()
    and public.can_manage_gate(request.society_id)
  limit 1;

  if v_request.id is null then
    raise exception 'Valid visitor pass not found';
  end if;

  return v_request;
end;
$$;

revoke all on function public.verify_visitor_pass(uuid) from public;
grant execute on function public.verify_visitor_pass(uuid) to authenticated;
