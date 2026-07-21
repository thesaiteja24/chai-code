create function public.update_preapproved_visit(
  p_request_id uuid,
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
  v_membership_id uuid;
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

  if p_valid_until <= p_valid_from or p_expected_arrival_at < p_valid_from or p_expected_arrival_at > p_valid_until then
    raise exception 'Visit validity window is invalid';
  end if;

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
    raise exception 'Visitor pass cannot be edited';
  end if;

  if exists (select 1 from public.visit_entries where visitor_request_id = p_request_id) then
    raise exception 'Visitor has already entered on this pass';
  end if;

  select * into v_request from public.visitor_requests where id = p_request_id;

  update public.visitors
  set full_name = trim(p_visitor_name),
      phone = nullif(trim(p_visitor_phone), ''),
      visitor_type = p_visitor_type,
      vehicle_number = nullif(trim(p_vehicle_number), ''),
      company_name = nullif(trim(p_company_name), '')
  where id = v_request.visitor_id;

  update public.visitor_requests
  set purpose = nullif(trim(p_purpose), ''),
      security_notes = nullif(trim(p_security_notes), ''),
      expected_arrival_at = p_expected_arrival_at,
      valid_from = p_valid_from,
      valid_until = p_valid_until,
      guest_count = p_guest_count,
      updated_at = now()
  where id = p_request_id
  returning * into v_request;

  insert into public.audit_logs (society_id, actor_id, action, entity_type, entity_id, new_data)
  values (v_request.society_id, v_membership_id, 'visitor.pass_updated', 'visitor_request', v_request.id, to_jsonb(v_request));

  return v_request;
end;
$$;

revoke all on function public.update_preapproved_visit(uuid, text, text, public.visitor_type, timestamptz, timestamptz, text, text, text, integer, timestamptz, text) from public;
grant execute on function public.update_preapproved_visit(uuid, text, text, public.visitor_type, timestamptz, timestamptz, text, text, text, integer, timestamptz, text) to authenticated;
