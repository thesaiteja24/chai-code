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
