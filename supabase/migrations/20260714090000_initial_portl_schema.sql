create extension if not exists "pgcrypto";

create type public.user_role as enum ('resident', 'guard', 'admin');
create type public.visitor_type as enum ('guest', 'delivery', 'cab', 'service_staff');
create type public.request_status as enum ('pending', 'approved', 'rejected', 'expired', 'cancelled');
create type public.visit_source as enum ('guard_request', 'resident_preapproval', 'admin_created');
create type public.complaint_status as enum ('open', 'in_progress', 'resolved', 'closed');
create type public.booking_status as enum ('pending', 'confirmed', 'cancelled', 'completed');
create type public.payment_status as enum ('created', 'pending', 'successful', 'failed', 'refunded');
create type public.due_status as enum ('unpaid', 'paid', 'overdue');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.societies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  city text,
  created_at timestamptz not null default now()
);

create table public.society_memberships (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.user_role not null,
  status text not null default 'active'
    check (status in ('invited', 'active', 'suspended', 'left')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (society_id, id),
  unique (society_id, user_id)
);

create table public.towers (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (society_id, id),
  unique (society_id, name)
);

create table public.flats (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  tower_id uuid not null,
  flat_number text not null,
  floor_number int,
  created_at timestamptz not null default now(),
  unique (society_id, id),
  foreign key (society_id, tower_id)
    references public.towers(society_id, id)
    on delete cascade,
  unique (tower_id, flat_number)
);

create table public.flat_members (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  flat_id uuid not null,
  membership_id uuid not null,
  member_type text not null
    check (member_type in ('owner', 'tenant', 'family_member', 'occupant')),
  is_primary boolean not null default false,
  can_approve_visitors boolean not null default true,
  can_book_amenities boolean not null default true,
  move_in_date date,
  move_out_date date,
  created_at timestamptz not null default now(),
  foreign key (society_id, flat_id)
    references public.flats(society_id, id)
    on delete cascade,
  foreign key (society_id, membership_id)
    references public.society_memberships(society_id, id)
    on delete cascade,
  unique (flat_id, membership_id)
);

create table public.gates (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  name text not null,
  gate_type text not null default 'main',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (society_id, name)
);

create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  name text not null,
  role text not null,
  phone text,
  shift_label text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.service_providers (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  name text not null,
  category text not null,
  phone text,
  rating numeric(2, 1),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint service_provider_rating_range
    check (rating is null or rating between 0 and 5)
);

create table public.visitors (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  full_name text not null,
  phone text,
  vehicle_number text,
  visitor_type public.visitor_type not null,
  company_name text,
  photo_url text,
  created_at timestamptz not null default now(),
  unique (society_id, id)
);

create table public.visitor_requests (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  visitor_id uuid not null,
  destination_flat_id uuid not null,
  requested_by uuid references public.society_memberships(id),
  request_source public.visit_source not null,
  status public.request_status not null default 'pending',
  purpose text,
  expected_arrival_at timestamptz,
  valid_from timestamptz not null default now(),
  valid_until timestamptz,
  decided_by uuid references public.society_memberships(id),
  decided_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint visitor_validity_range
    check (valid_until is null or valid_until > valid_from),
  constraint visitor_request_decision_check check (
    (status = 'pending' and decided_at is null)
    or (status in ('approved', 'rejected') and decided_at is not null)
    or status in ('expired', 'cancelled')
  ),
  foreign key (society_id, visitor_id)
    references public.visitors(society_id, id)
    on delete cascade,
  foreign key (society_id, destination_flat_id)
    references public.flats(society_id, id)
);

create table public.visitor_request_responses (
  id uuid primary key default gen_random_uuid(),
  visitor_request_id uuid not null references public.visitor_requests(id) on delete cascade,
  responded_by uuid references public.society_memberships(id) on delete set null,
  decision public.request_status not null check (decision in ('approved', 'rejected')),
  note text,
  responded_at timestamptz not null default now()
);

create table public.visit_entries (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  visitor_request_id uuid references public.visitor_requests(id) on delete set null,
  visitor_id uuid not null references public.visitors(id),
  flat_id uuid not null references public.flats(id),
  entry_gate_id uuid references public.gates(id),
  exit_gate_id uuid references public.gates(id),
  entered_by uuid references public.society_memberships(id),
  exited_by uuid references public.society_memberships(id),
  entered_at timestamptz not null default now(),
  exited_at timestamptz,
  entry_method text not null default 'manual'
    check (entry_method in ('manual', 'preapproved', 'approved_request')),
  notes text,
  check (exited_at is null or exited_at >= entered_at)
);

create table public.push_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  expo_push_token text not null,
  platform text check (platform in ('ios', 'android')),
  device_name text,
  is_active boolean not null default true,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, expo_push_token)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  notification_type text,
  data jsonb not null default '{}'::jsonb,
  entity_type text,
  entity_id uuid,
  delivery_status text not null default 'pending'
    check (delivery_status in ('pending', 'sent', 'failed', 'skipped')),
  sent_at timestamptz,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.notices (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  created_by uuid references public.society_memberships(id) on delete set null,
  title text not null,
  body text not null,
  is_pinned boolean not null default false,
  published_at timestamptz not null default now(),
  expires_at timestamptz,
  constraint notice_title_not_blank
    check (length(trim(title)) > 0),
  constraint notice_expiry_valid
    check (expires_at is null or expires_at > published_at)
);

create table public.notice_attachments (
  id uuid primary key default gen_random_uuid(),
  notice_id uuid not null references public.notices(id) on delete cascade,
  file_url text not null,
  file_name text,
  created_at timestamptz not null default now()
);

create table public.polls (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  created_by uuid references public.society_memberships(id) on delete set null,
  question text not null,
  is_active boolean not null default true,
  closes_at timestamptz,
  created_at timestamptz not null default now(),
  constraint poll_question_not_blank
    check (length(trim(question)) > 0),
  constraint poll_closing_time_valid
    check (closes_at is null or closes_at > created_at)
);

create table public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  label text not null,
  constraint poll_option_not_blank
    check (length(trim(label)) > 0),
  unique (poll_id, id)
);

create table public.poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  option_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (poll_id, user_id),
  foreign key (poll_id, option_id)
    references public.poll_options(poll_id, id)
    on delete cascade
);

create table public.complaint_categories (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  unique (society_id, name)
);

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  flat_id uuid references public.flats(id) on delete set null,
  category_id uuid references public.complaint_categories(id) on delete set null,
  created_by uuid references public.society_memberships(id) on delete set null,
  assigned_to uuid references public.society_memberships(id) on delete set null,
  title text not null,
  description text not null,
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high', 'urgent')),
  status public.complaint_status not null default 'open',
  resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table public.complaint_messages (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  sender_id uuid references public.society_memberships(id) on delete set null,
  message text not null,
  attachment_url text,
  is_internal boolean not null default false,
  created_at timestamptz not null default now(),
  constraint complaint_message_not_blank
    check (length(trim(message)) > 0)
);

create table public.complaint_status_history (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  old_status public.complaint_status,
  new_status public.complaint_status not null,
  changed_by uuid references public.society_memberships(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create table public.amenities (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  name text not null,
  description text,
  location text,
  capacity int,
  booking_fee numeric(10, 2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint amenity_capacity_positive
    check (capacity is null or capacity > 0),
  constraint amenity_booking_fee_positive check (booking_fee >= 0)
);

create table public.amenity_slots (
  id uuid primary key default gen_random_uuid(),
  amenity_id uuid not null references public.amenities(id) on delete cascade,
  day_of_week int not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (end_time > start_time),
  unique (amenity_id, day_of_week, start_time, end_time)
);

create table public.amenity_bookings (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  amenity_id uuid not null references public.amenities(id) on delete cascade,
  slot_id uuid not null references public.amenity_slots(id) on delete restrict,
  booking_date date not null,
  booked_by uuid references public.society_memberships(id) on delete set null,
  flat_id uuid references public.flats(id) on delete set null,
  attendee_count int not null default 1 check (attendee_count > 0),
  status public.booking_status not null default 'confirmed',
  payment_status public.payment_status not null default 'created',
  created_at timestamptz not null default now()
);

create table public.maintenance_dues (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  flat_id uuid not null references public.flats(id) on delete cascade,
  title text not null,
  amount numeric(10, 2) not null,
  due_date date not null,
  status public.due_status not null default 'unpaid',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  constraint maintenance_amount_positive check (amount >= 0)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  flat_id uuid references public.flats(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  payment_type text not null check (payment_type in ('maintenance', 'amenity', 'other')),
  reference_type text,
  reference_id uuid,
  amount numeric(10, 2) not null check (amount >= 0),
  currency text not null default 'INR',
  provider text not null default 'mock',
  provider_payment_id text,
  status public.payment_status not null default 'created',
  paid_at timestamptz,
  failure_reason text,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies(id) on delete cascade,
  actor_id uuid references public.society_memberships(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create index society_memberships_user_idx on public.society_memberships(user_id, status);
create index society_memberships_society_role_idx on public.society_memberships(society_id, role, status);
create index flat_members_flat_idx on public.flat_members(flat_id, can_approve_visitors);
create index flats_society_tower_idx on public.flats(society_id, tower_id);
create index visitor_requests_flat_status_idx on public.visitor_requests(destination_flat_id, status, created_at desc);
create index visitor_requests_society_status_idx on public.visitor_requests(society_id, status, created_at desc);
create index visit_entries_society_entered_idx on public.visit_entries(society_id, entered_at desc);
create index active_visit_entries_idx
  on public.visit_entries(society_id, entered_at desc)
  where exited_at is null;
create unique index one_entry_per_request
  on public.visit_entries(visitor_request_id)
  where visitor_request_id is not null;
create index upcoming_preapprovals_idx
  on public.visitor_requests(society_id, destination_flat_id, valid_from, valid_until)
  where request_source = 'resident_preapproval'
    and status = 'approved';
create unique index one_confirmed_booking_per_slot_date
  on public.amenity_bookings(slot_id, booking_date)
  where status in ('pending', 'confirmed');
create unique index one_active_payment_per_reference
  on public.payments(reference_type, reference_id)
  where status in ('created', 'pending', 'successful')
    and reference_id is not null;
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);
create index complaints_society_status_idx on public.complaints(society_id, status, created_at desc);
create index payments_reference_idx on public.payments(reference_type, reference_id);

alter table public.profiles enable row level security;
alter table public.societies enable row level security;
alter table public.society_memberships enable row level security;
alter table public.towers enable row level security;
alter table public.flats enable row level security;
alter table public.flat_members enable row level security;
alter table public.gates enable row level security;
alter table public.staff_members enable row level security;
alter table public.service_providers enable row level security;
alter table public.visitors enable row level security;
alter table public.visitor_requests enable row level security;
alter table public.visitor_request_responses enable row level security;
alter table public.visit_entries enable row level security;
alter table public.push_devices enable row level security;
alter table public.notifications enable row level security;
alter table public.notices enable row level security;
alter table public.notice_attachments enable row level security;
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;
alter table public.complaint_categories enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_messages enable row level security;
alter table public.complaint_status_history enable row level security;
alter table public.amenities enable row level security;
alter table public.amenity_slots enable row level security;
alter table public.amenity_bookings enable row level security;
alter table public.maintenance_dues enable row level security;
alter table public.payments enable row level security;
alter table public.audit_logs enable row level security;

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

create policy "users read and update own profile"
on public.profiles for select
using (id = auth.uid());

create policy "users update own profile"
on public.profiles for update
using (id = auth.uid())
with check (id = auth.uid());

create policy "same society can read profiles"
on public.profiles for select
using (
  exists (
    select 1
    from public.society_memberships viewer
    join public.society_memberships target on target.user_id = profiles.id
    where viewer.user_id = auth.uid()
      and viewer.status = 'active'
      and target.status = 'active'
      and viewer.society_id = target.society_id
  )
);

create policy "members read own society"
on public.societies for select
using (public.is_member_of_society(id));

create policy "members read memberships in society"
on public.society_memberships for select
using (public.is_member_of_society(society_id));

create policy "admins manage memberships"
on public.society_memberships for all
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read towers"
on public.towers for select
using (public.is_member_of_society(society_id));

create policy "admins manage towers"
on public.towers for all
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read flats"
on public.flats for select
using (public.is_member_of_society(society_id));

create policy "admins manage flats"
on public.flats for all
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read flat members"
on public.flat_members for select
using (public.is_member_of_society(society_id));

create policy "admins manage flat members"
on public.flat_members for all
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read society operations tables"
on public.gates for select using (public.is_member_of_society(society_id));
create policy "admins manage gates"
on public.gates for all
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read staff"
on public.staff_members for select using (public.is_member_of_society(society_id));
create policy "admins manage staff"
on public.staff_members for all
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read providers"
on public.service_providers for select using (public.is_member_of_society(society_id));
create policy "admins manage providers"
on public.service_providers for all
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read visitors"
on public.visitors for select using (public.is_member_of_society(society_id));

create policy "members read relevant visitor requests"
on public.visitor_requests for select
using (
  public.is_member_of_society(society_id)
  and (
    public.has_role('guard', society_id)
    or public.has_role('admin', society_id)
    or public.can_access_flat(destination_flat_id)
  )
);

create policy "members read relevant visitor responses"
on public.visitor_request_responses for select
using (
  exists (
    select 1
    from public.visitor_requests vr
    where vr.id = visitor_request_id
      and public.is_member_of_society(vr.society_id)
      and (
        public.has_role('guard', vr.society_id)
        or public.has_role('admin', vr.society_id)
        or public.can_access_flat(vr.destination_flat_id)
      )
  )
);

create policy "members read relevant visit entries"
on public.visit_entries for select
using (
  public.is_member_of_society(society_id)
  and (
    public.has_role('guard', society_id)
    or public.has_role('admin', society_id)
    or public.can_access_flat(flat_id)
  )
);

create policy "users manage own push devices"
on public.push_devices for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "users read own notifications"
on public.notifications for select
using (user_id = auth.uid());

create policy "members read notices"
on public.notices for select using (public.is_member_of_society(society_id));
create policy "admins manage notices"
on public.notices for all
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read notice attachments"
on public.notice_attachments for select
using (
  exists (
    select 1 from public.notices n
    where n.id = notice_id and public.is_member_of_society(n.society_id)
  )
);

create policy "admins manage notice attachments"
on public.notice_attachments for all
using (
  exists (
    select 1 from public.notices n
    where n.id = notice_id and public.has_role('admin', n.society_id)
  )
)
with check (
  exists (
    select 1 from public.notices n
    where n.id = notice_id and public.has_role('admin', n.society_id)
  )
);

create policy "members read polls"
on public.polls for select using (public.is_member_of_society(society_id));
create policy "admins manage polls"
on public.polls for all
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read poll options"
on public.poll_options for select
using (
  exists (
    select 1 from public.polls p
    where p.id = poll_id and public.is_member_of_society(p.society_id)
  )
);

create policy "admins manage poll options"
on public.poll_options for all
using (
  exists (
    select 1 from public.polls p
    where p.id = poll_id and public.has_role('admin', p.society_id)
  )
)
with check (
  exists (
    select 1 from public.polls p
    where p.id = poll_id and public.has_role('admin', p.society_id)
  )
);

create policy "members read poll votes"
on public.poll_votes for select
using (
  user_id = auth.uid()
  or (
    exists (
      select 1 from public.polls p
      where p.id = poll_id and public.has_role('admin', p.society_id)
    )
  )
);

create policy "members read complaint categories"
on public.complaint_categories for select using (public.is_member_of_society(society_id));
create policy "admins manage complaint categories"
on public.complaint_categories for all
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read relevant complaints"
on public.complaints for select
using (
  public.is_member_of_society(society_id)
  and (
    public.has_role('admin', society_id)
    or created_by = public.membership_id_for_society(society_id)
    or assigned_to = public.membership_id_for_society(society_id)
  )
);

create policy "members create complaints"
on public.complaints for insert
with check (
  public.is_member_of_society(society_id)
  and created_by = public.membership_id_for_society(society_id)
  and (flat_id is null or public.can_access_flat(flat_id))
  and assigned_to is null
  and priority = 'medium'
  and status = 'open'
  and resolution_note is null
  and resolved_at is null
);

create policy "admins update complaints"
on public.complaints for update
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read relevant complaint messages"
on public.complaint_messages for select
using (
  exists (
    select 1
    from public.complaints c
    where c.id = complaint_id
      and public.is_member_of_society(c.society_id)
      and (
        public.has_role('admin', c.society_id)
        or c.created_by = public.membership_id_for_society(c.society_id)
        or c.assigned_to = public.membership_id_for_society(c.society_id)
      )
      and (is_internal = false or public.has_role('admin', c.society_id))
  )
);

create policy "authorized members add complaint messages"
on public.complaint_messages for insert
with check (
  exists (
    select 1
    from public.complaints c
    where c.id = complaint_id
      and sender_id = public.membership_id_for_society(c.society_id)
  )
  and exists (
    select 1
    from public.complaints c
    where c.id = complaint_id
      and public.is_member_of_society(c.society_id)
      and (
        c.created_by = public.membership_id_for_society(c.society_id)
        or c.assigned_to = public.membership_id_for_society(c.society_id)
        or public.has_role('admin', c.society_id)
      )
  )
  and (
    is_internal = false
    or exists (
      select 1
      from public.complaints c
      where c.id = complaint_id
        and public.has_role('admin', c.society_id)
    )
  )
);

create policy "members read complaint status history"
on public.complaint_status_history for select
using (
  exists (
    select 1
    from public.complaints c
    where c.id = complaint_id
      and public.is_member_of_society(c.society_id)
      and (
        public.has_role('admin', c.society_id)
        or c.created_by = public.membership_id_for_society(c.society_id)
        or c.assigned_to = public.membership_id_for_society(c.society_id)
      )
  )
);

create policy "admins add complaint status history"
on public.complaint_status_history for insert
with check (
  exists (
    select 1
    from public.complaints c
    where c.id = complaint_id
      and public.has_role('admin', c.society_id)
  )
);

create policy "members read amenities"
on public.amenities for select using (public.is_member_of_society(society_id));
create policy "admins manage amenities"
on public.amenities for all
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read amenity slots"
on public.amenity_slots for select
using (
  exists (
    select 1 from public.amenities a
    where a.id = amenity_id and public.is_member_of_society(a.society_id)
  )
);

create policy "admins manage amenity slots"
on public.amenity_slots for all
using (
  exists (
    select 1 from public.amenities a
    where a.id = amenity_id and public.has_role('admin', a.society_id)
  )
)
with check (
  exists (
    select 1 from public.amenities a
    where a.id = amenity_id and public.has_role('admin', a.society_id)
  )
);

create policy "members read relevant amenity bookings"
on public.amenity_bookings for select
using (
  public.is_member_of_society(society_id)
  and (
    public.has_role('admin', society_id)
    or booked_by = public.membership_id_for_society(society_id)
    or public.can_access_flat(flat_id)
  )
);

create policy "admins update amenity bookings"
on public.amenity_bookings for update
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read relevant dues"
on public.maintenance_dues for select
using (
  public.is_member_of_society(society_id)
  and (public.has_role('admin', society_id) or public.can_access_flat(flat_id))
);

create policy "admins manage dues"
on public.maintenance_dues for all
using (public.has_role('admin', society_id))
with check (public.has_role('admin', society_id));

create policy "members read relevant payments"
on public.payments for select
using (
  public.is_member_of_society(society_id)
  and (
    public.has_role('admin', society_id)
    or user_id = auth.uid()
    or public.can_access_flat(flat_id)
  )
);

create policy "admins read audit logs"
on public.audit_logs for select
using (public.has_role('admin', society_id));

revoke all on function public.approve_visitor_request(uuid, text) from public;
revoke all on function public.reject_visitor_request(uuid, text) from public;
revoke all on function public.create_preapproved_visit(
  uuid,
  text,
  text,
  public.visitor_type,
  timestamptz,
  timestamptz,
  text,
  text,
  text
) from public;
revoke all on function public.create_guard_visitor_request(
  uuid,
  text,
  text,
  public.visitor_type,
  text,
  text,
  text,
  timestamptz,
  timestamptz
) from public;
revoke all on function public.mark_visitor_entry(uuid, uuid, text) from public;
revoke all on function public.mark_visitor_exit(uuid, uuid) from public;
revoke all on function public.cast_poll_vote(uuid, uuid) from public;
revoke all on function public.book_amenity_slot(uuid, date, uuid, int) from public;
revoke all on function public.mark_notification_read(uuid) from public;
revoke all on function public.initialize_maintenance_payment(uuid) from public;

grant execute on function public.approve_visitor_request(uuid, text) to authenticated;
grant execute on function public.reject_visitor_request(uuid, text) to authenticated;
grant execute on function public.create_preapproved_visit(
  uuid,
  text,
  text,
  public.visitor_type,
  timestamptz,
  timestamptz,
  text,
  text,
  text
) to authenticated;
grant execute on function public.create_guard_visitor_request(
  uuid,
  text,
  text,
  public.visitor_type,
  text,
  text,
  text,
  timestamptz,
  timestamptz
) to authenticated;
grant execute on function public.mark_visitor_entry(uuid, uuid, text) to authenticated;
grant execute on function public.mark_visitor_exit(uuid, uuid) to authenticated;
grant execute on function public.cast_poll_vote(uuid, uuid) to authenticated;
grant execute on function public.book_amenity_slot(uuid, date, uuid, int) to authenticated;
grant execute on function public.mark_notification_read(uuid) to authenticated;
grant execute on function public.initialize_maintenance_payment(uuid) to authenticated;
