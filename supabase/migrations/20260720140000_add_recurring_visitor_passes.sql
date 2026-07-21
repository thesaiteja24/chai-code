create table public.recurring_visitor_passes (
  id uuid primary key default public.uuid_v7(),
  membership_id uuid not null references public.society_memberships(id) on delete cascade,
  flat_id uuid not null references public.flats(id) on delete cascade,
  visitor_name text not null,
  visitor_phone text,
  visitor_type public.visitor_type not null default 'guest',
  company_name text,
  vehicle_number text,
  purpose text,
  security_notes text,
  guest_count integer not null default 1 check (guest_count > 0 and guest_count <= 50),
  weekdays smallint[] not null check (cardinality(weekdays) > 0 and weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  start_time time not null,
  duration_minutes integer not null check (duration_minutes between 30 and 1440),
  starts_on date not null default current_date,
  ends_on date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or ends_on >= starts_on)
);

alter table public.visitor_requests
  add column if not exists recurring_pass_id uuid references public.recurring_visitor_passes(id) on delete set null;

create unique index visitor_requests_recurring_occurrence_idx
  on public.visitor_requests(recurring_pass_id, ((valid_from at time zone 'UTC')::date))
  where recurring_pass_id is not null;

alter table public.recurring_visitor_passes enable row level security;

create policy "residents manage own recurring passes"
on public.recurring_visitor_passes for all
using (membership_id = public.current_membership_id())
with check (membership_id = public.current_membership_id());

create function public.create_recurring_visitor_occurrence(p_recurring_pass_id uuid)
returns public.visitor_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_schedule public.recurring_visitor_passes;
  v_request public.visitor_requests;
  v_start timestamptz;
begin
  select * into v_schedule
  from public.recurring_visitor_passes
  where id = p_recurring_pass_id
    and membership_id = public.current_membership_id()
    and is_active = true;

  if v_schedule.id is null then
    raise exception 'Recurring pass is not available';
  end if;

  if current_date < v_schedule.starts_on or (v_schedule.ends_on is not null and current_date > v_schedule.ends_on) or not (extract(dow from current_date)::smallint = any(v_schedule.weekdays)) then
    raise exception 'This pass is not scheduled for today';
  end if;

  v_start := greatest(now(), current_date + v_schedule.start_time);
  select * into v_request from public.create_preapproved_visit(
    v_schedule.flat_id, v_schedule.visitor_name, v_schedule.visitor_phone, v_schedule.visitor_type,
    v_start, v_start + make_interval(mins => v_schedule.duration_minutes), v_schedule.purpose,
    v_schedule.vehicle_number, v_schedule.company_name, v_schedule.guest_count, v_start, v_schedule.security_notes
  );

  update public.visitor_requests set recurring_pass_id = v_schedule.id where id = v_request.id returning * into v_request;
  return v_request;
end;
$$;

revoke all on function public.create_recurring_visitor_occurrence(uuid) from public;
grant execute on function public.create_recurring_visitor_occurrence(uuid) to authenticated;
