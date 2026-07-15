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
