create or replace function public.generate_visitor_pass_pin()
returns text
language plpgsql
volatile
set search_path = public
as $$
declare
  v_pin text;
begin
  loop
    v_pin := lpad(floor(random() * 1000000)::integer::text, 6, '0');
    exit when not exists (select 1 from public.visitor_requests where pass_pin = v_pin);
  end loop;

  return v_pin;
end;
$$;

alter table public.visitor_requests
  add column if not exists pass_pin text not null default public.generate_visitor_pass_pin()
    check (pass_pin ~ '^[0-9]{6}$'),
  add column if not exists arrived_at timestamptz;

create unique index if not exists visitor_requests_pass_pin_idx
  on public.visitor_requests(pass_pin);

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

  update public.visitor_requests
  set arrived_at = coalesce(arrived_at, now()), updated_at = now()
  where id = v_request.id
  returning * into v_request;

  return v_request;
end;
$$;

create function public.verify_visitor_pass_pin(p_pass_pin text)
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
  where request.pass_pin = trim(p_pass_pin)
    and request.status = 'approved'
    and request.valid_from <= now()
    and request.valid_until >= now()
    and public.can_manage_gate(request.society_id)
  limit 1;

  if v_request.id is null then
    raise exception 'Valid visitor pass not found';
  end if;

  update public.visitor_requests
  set arrived_at = coalesce(arrived_at, now()), updated_at = now()
  where id = v_request.id
  returning * into v_request;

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
    select 1 from public.gates where id = p_gate_id and society_id = v_request.society_id and is_active = true
  ) then
    raise exception 'Invalid gate';
  end if;

  update public.visitor_requests
  set arrived_at = coalesce(arrived_at, now()), updated_at = now()
  where id = v_request.id
  returning * into v_request;

  insert into public.visit_entries (
    society_id, visitor_request_id, visitor_id, flat_id, entry_gate_id, entered_by, entry_method, notes
  ) values (
    v_request.society_id, v_request.id, v_request.visitor_id, v_request.destination_flat_id,
    p_gate_id, v_membership_id,
    case when v_request.request_source = 'resident_preapproval' then 'preapproved' else 'approved_request' end,
    p_notes
  ) returning * into v_entry;

  insert into public.audit_logs (society_id, actor_id, action, entity_type, entity_id, new_data)
  values (v_entry.society_id, v_membership_id, 'visitor.entered', 'visit_entry', v_entry.id, to_jsonb(v_entry));

  return v_entry;
end;
$$;

revoke all on function public.verify_visitor_pass_pin(text) from public;
grant execute on function public.verify_visitor_pass_pin(text) to authenticated;
