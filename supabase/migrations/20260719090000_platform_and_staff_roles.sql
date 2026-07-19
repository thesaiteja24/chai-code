-- Platform roles are intentionally separate from society memberships.
create table public.platform_admins (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.staff_members rename column role to staff_type;
alter table public.staff_members add column membership_id uuid;
alter table public.staff_members
  add constraint staff_members_membership_id_key unique (membership_id);
alter table public.staff_members
  add constraint staff_members_society_membership_id_fkey
  foreign key (society_id, membership_id)
  references public.society_memberships(society_id, id)
  on delete cascade;
alter table public.staff_members
  add constraint staff_members_staff_type_not_blank
  check (length(trim(staff_type)) > 0);

-- Existing guard accounts become authenticated staff accounts with guard access.
insert into public.staff_members (
  society_id,
  membership_id,
  name,
  staff_type,
  phone,
  is_active
)
select
  sm.society_id,
  sm.id,
  p.full_name,
  'guard',
  p.phone,
  true
from public.society_memberships sm
join public.profiles p on p.id = sm.user_id
where sm.role = 'guard'
on conflict (membership_id) do update
set
  staff_type = excluded.staff_type,
  name = excluded.name,
  phone = excluded.phone,
  is_active = true;

update public.society_memberships
set role = 'staff', updated_at = now()
where role = 'guard';

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.platform_admins
    where user_id = auth.uid()
  )
$$;

create or replace function public.has_staff_type(
  p_staff_type text,
  p_society_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.staff_members staff
    join public.society_memberships membership on membership.id = staff.membership_id
    where membership.user_id = auth.uid()
      and membership.society_id = p_society_id
      and membership.role = 'staff'
      and membership.status = 'active'
      and staff.is_active = true
      and lower(staff.staff_type) = lower(trim(p_staff_type))
  )
$$;

create or replace function public.can_manage_gate(p_society_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_role('admin', p_society_id)
    or public.has_staff_type('guard', p_society_id)
$$;

alter table public.platform_admins enable row level security;

create policy "users read own platform role"
on public.platform_admins for select
using (user_id = auth.uid());

create policy "super admins manage platform roles"
on public.platform_admins for all
using (public.is_super_admin())
with check (public.is_super_admin());

create policy "super admins read societies"
on public.societies for select
using (public.is_super_admin());

create policy "super admins manage societies"
on public.societies for all
using (public.is_super_admin())
with check (public.is_super_admin());

create policy "super admins read memberships"
on public.society_memberships for select
using (public.is_super_admin());

drop policy "admins manage memberships" on public.society_memberships;

create policy "super admins manage memberships"
on public.society_memberships for all
using (public.is_super_admin())
with check (public.is_super_admin());

create policy "society admins manage residents and staff"
on public.society_memberships for all
using (
  public.has_role('admin', society_id)
  and role in ('resident', 'staff')
)
with check (
  public.has_role('admin', society_id)
  and role in ('resident', 'staff')
);

drop policy "members read relevant visitor requests" on public.visitor_requests;
create policy "members read relevant visitor requests"
on public.visitor_requests for select
using (
  public.is_member_of_society(society_id)
  and (
    public.can_manage_gate(society_id)
    or public.can_access_flat(destination_flat_id)
  )
);

drop policy "members read relevant visitor responses" on public.visitor_request_responses;
create policy "members read relevant visitor responses"
on public.visitor_request_responses for select
using (
  exists (
    select 1
    from public.visitor_requests request
    where request.id = visitor_request_id
      and public.is_member_of_society(request.society_id)
      and (
        public.can_manage_gate(request.society_id)
        or public.can_access_flat(request.destination_flat_id)
      )
  )
);

drop policy "members read relevant visit entries" on public.visit_entries;
create policy "members read relevant visit entries"
on public.visit_entries for select
using (
  public.is_member_of_society(society_id)
  and (
    public.can_manage_gate(society_id)
    or public.can_access_flat(flat_id)
  )
);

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

  insert into public.visitors (
    society_id, full_name, phone, vehicle_number, visitor_type, company_name
  ) values (
    v_society_id, trim(p_visitor_name), p_visitor_phone, p_vehicle_number, p_visitor_type, p_company_name
  ) returning id into v_visitor_id;

  insert into public.visitor_requests (
    society_id, visitor_id, destination_flat_id, requested_by, request_source,
    status, purpose, expected_arrival_at, valid_from, valid_until
  ) values (
    v_society_id, v_visitor_id, p_flat_id, v_membership_id, 'guard_request',
    'pending', p_purpose, p_expected_arrival_at, p_expected_arrival_at, p_valid_until
  ) returning * into v_request;

  insert into public.notifications (
    society_id, user_id, title, body, notification_type, data, entity_type, entity_id
  )
  select
    v_society_id,
    membership.user_id,
    'Visitor approval needed',
    trim(p_visitor_name) || ' is waiting at the gate',
    'visitor_request',
    jsonb_build_object('visitorRequestId', v_request.id, 'screen', 'visitor-request'),
    'visitor_request',
    v_request.id
  from public.flat_members flat_member
  join public.society_memberships membership on membership.id = flat_member.membership_id
  where flat_member.flat_id = p_flat_id
    and flat_member.can_approve_visitors = true
    and membership.status = 'active'
    and (flat_member.move_in_date is null or flat_member.move_in_date <= current_date)
    and (flat_member.move_out_date is null or flat_member.move_out_date >= current_date);

  insert into public.audit_logs (
    society_id, actor_id, action, entity_type, entity_id, new_data
  ) values (
    v_request.society_id, v_membership_id, 'visitor.requested', 'visitor_request', v_request.id, to_jsonb(v_request)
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
    p_notes
  ) returning * into v_entry;

  insert into public.audit_logs (
    society_id, actor_id, action, entity_type, entity_id, new_data
  ) values (
    v_entry.society_id, v_membership_id, 'visitor.entered', 'visit_entry', v_entry.id, to_jsonb(v_entry)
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

  select id into v_membership_id
  from public.society_memberships
  where user_id = auth.uid()
    and society_id = v_entry.society_id
    and status = 'active'
    and public.can_manage_gate(society_id)
  limit 1;

  if v_membership_id is null then
    raise exception 'Exit marking not allowed';
  end if;

  if p_gate_id is not null and not exists (
    select 1 from public.gates
    where id = p_gate_id and society_id = v_entry.society_id and is_active = true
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
    society_id, actor_id, action, entity_type, entity_id, new_data
  ) values (
    v_entry.society_id, v_membership_id, 'visitor.exited', 'visit_entry', v_entry.id, to_jsonb(v_entry)
  );

  return v_entry;
end;
$$;
