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
