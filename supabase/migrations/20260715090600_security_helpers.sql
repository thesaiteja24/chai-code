create or replace function public.current_membership_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id
  from public.society_memberships
  where user_id = auth.uid()
    and status = 'active'
  order by created_at
  limit 1
$$;

create or replace function public.current_society_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select society_id
  from public.society_memberships
  where user_id = auth.uid()
    and status = 'active'
  order by created_at
  limit 1
$$;

create or replace function public.membership_id_for_society(p_society_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id
  from public.society_memberships
  where user_id = auth.uid()
    and society_id = p_society_id
    and status = 'active'
  limit 1
$$;

create or replace function public.is_member_of_society(p_society_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.society_memberships
    where user_id = auth.uid()
      and society_id = p_society_id
      and status = 'active'
  )
$$;

create or replace function public.has_role(
  p_role public.user_role,
  p_society_id uuid default null
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.society_memberships
    where user_id = auth.uid()
      and society_id = coalesce(p_society_id, public.current_society_id())
      and role = p_role
      and status = 'active'
  )
$$;

create or replace function public.can_access_flat(p_flat_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.flat_members fm
    join public.society_memberships sm on sm.id = fm.membership_id
    where sm.user_id = auth.uid()
      and sm.status = 'active'
      and fm.flat_id = p_flat_id
      and (fm.move_in_date is null or fm.move_in_date <= current_date)
      and (fm.move_out_date is null or fm.move_out_date >= current_date)
  )
$$;

create or replace function public.can_approve_for_flat(p_flat_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.flat_members fm
    join public.society_memberships sm on sm.id = fm.membership_id
    where sm.user_id = auth.uid()
      and sm.status = 'active'
      and fm.flat_id = p_flat_id
      and fm.can_approve_visitors = true
      and (fm.move_in_date is null or fm.move_in_date <= current_date)
      and (fm.move_out_date is null or fm.move_out_date >= current_date)
  )
$$;
