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
