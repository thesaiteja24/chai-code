-- Optional demo auth password:
-- PGOPTIONS="-c app.demo_password=${DEMO_PASSWORD:-password}" supabase db reset
do $$
declare
  v_password text := coalesce(nullif(current_setting('app.demo_password', true), ''), 'password');

  v_super_admin_user_id uuid;
  v_admin_user_id uuid;
  v_guard_user_id uuid;
  v_resident_user_id uuid;
  v_resident_two_user_id uuid;

  v_society_id uuid;
  v_tower_a_id uuid;
  v_tower_b_id uuid;
  v_flat_a1201_id uuid;
  v_flat_a804_id uuid;
  v_flat_b302_id uuid;
  v_main_gate_id uuid;
  v_service_gate_id uuid;

  v_admin_membership_id uuid;
  v_guard_membership_id uuid;
  v_resident_membership_id uuid;
  v_resident_two_membership_id uuid;

  v_poll_id uuid;
  v_maintenance_category_id uuid;
  v_housekeeping_category_id uuid;
  v_clubhouse_id uuid;
  v_badminton_id uuid;

  v_delivery_visitor_id uuid;
  v_guest_visitor_id uuid;
  v_cab_visitor_id uuid;
  v_pending_request_id uuid;
  v_preapproved_request_id uuid;
  v_approved_request_id uuid;
begin
  insert into auth.instances (id, uuid, raw_base_config, created_at, updated_at)
  values (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000000',
    '{}',
    now(),
    now()
  )
  on conflict (id) do nothing;

  select id into v_super_admin_user_id from auth.users where email = 'superadmin@portl';
  v_super_admin_user_id := coalesce(v_super_admin_user_id, public.uuid_v7());

  insert into auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    email_change_token_current,
    phone_change,
    phone_change_token,
    reauthentication_token,
    email_change_confirm_status,
    is_sso_user,
    is_anonymous,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  ) values (
    v_super_admin_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'superadmin@portl',
    extensions.crypt(v_password, extensions.gen_salt('bf')),
    now(),
    '', '', '', '', '', '', '', '', 0, false, false,
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Samira Super Admin"}'::jsonb,
    now(),
    now()
  )
  on conflict (id) do update
  set
    encrypted_password = excluded.encrypted_password,
    email_confirmed_at = excluded.email_confirmed_at,
    confirmation_token = excluded.confirmation_token,
    recovery_token = excluded.recovery_token,
    email_change_token_new = excluded.email_change_token_new,
    email_change = excluded.email_change,
    email_change_token_current = excluded.email_change_token_current,
    phone_change = excluded.phone_change,
    phone_change_token = excluded.phone_change_token,
    reauthentication_token = excluded.reauthentication_token,
    email_change_confirm_status = excluded.email_change_confirm_status,
    is_sso_user = excluded.is_sso_user,
    is_anonymous = excluded.is_anonymous,
    raw_app_meta_data = excluded.raw_app_meta_data,
    raw_user_meta_data = excluded.raw_user_meta_data,
    updated_at = now();

  select id into v_admin_user_id from auth.users where email = 'admin@portl';
  v_admin_user_id := coalesce(v_admin_user_id, public.uuid_v7());

  insert into auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    email_change_token_current,
    phone_change,
    phone_change_token,
    reauthentication_token,
    email_change_confirm_status,
    is_sso_user,
    is_anonymous,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  ) values (
    v_admin_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'admin@portl',
    extensions.crypt(v_password, extensions.gen_salt('bf')),
    now(),
    '', '', '', '', '', '', '', '', 0, false, false,
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Aarav Admin"}'::jsonb,
    now(),
    now()
  )
  on conflict (id) do update
  set
    encrypted_password = excluded.encrypted_password,
    email_confirmed_at = excluded.email_confirmed_at,
    confirmation_token = excluded.confirmation_token,
    recovery_token = excluded.recovery_token,
    email_change_token_new = excluded.email_change_token_new,
    email_change = excluded.email_change,
    email_change_token_current = excluded.email_change_token_current,
    phone_change = excluded.phone_change,
    phone_change_token = excluded.phone_change_token,
    reauthentication_token = excluded.reauthentication_token,
    email_change_confirm_status = excluded.email_change_confirm_status,
    is_sso_user = excluded.is_sso_user,
    is_anonymous = excluded.is_anonymous,
    raw_app_meta_data = excluded.raw_app_meta_data,
    raw_user_meta_data = excluded.raw_user_meta_data,
    updated_at = now();

  select id into v_guard_user_id from auth.users where email = 'guard@portl';
  v_guard_user_id := coalesce(v_guard_user_id, public.uuid_v7());

  insert into auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    email_change_token_current,
    phone_change,
    phone_change_token,
    reauthentication_token,
    email_change_confirm_status,
    is_sso_user,
    is_anonymous,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  ) values (
    v_guard_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'guard@portl',
    extensions.crypt(v_password, extensions.gen_salt('bf')),
    now(),
    '', '', '', '', '', '', '', '', 0, false, false,
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Gopal Guard"}'::jsonb,
    now(),
    now()
  )
  on conflict (id) do update
  set
    encrypted_password = excluded.encrypted_password,
    email_confirmed_at = excluded.email_confirmed_at,
    confirmation_token = excluded.confirmation_token,
    recovery_token = excluded.recovery_token,
    email_change_token_new = excluded.email_change_token_new,
    email_change = excluded.email_change,
    email_change_token_current = excluded.email_change_token_current,
    phone_change = excluded.phone_change,
    phone_change_token = excluded.phone_change_token,
    reauthentication_token = excluded.reauthentication_token,
    email_change_confirm_status = excluded.email_change_confirm_status,
    is_sso_user = excluded.is_sso_user,
    is_anonymous = excluded.is_anonymous,
    raw_app_meta_data = excluded.raw_app_meta_data,
    raw_user_meta_data = excluded.raw_user_meta_data,
    updated_at = now();

  select id into v_resident_user_id from auth.users where email = 'resident@portl';
  v_resident_user_id := coalesce(v_resident_user_id, public.uuid_v7());

  insert into auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    email_change_token_current,
    phone_change,
    phone_change_token,
    reauthentication_token,
    email_change_confirm_status,
    is_sso_user,
    is_anonymous,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  ) values (
    v_resident_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'resident@portl',
    extensions.crypt(v_password, extensions.gen_salt('bf')),
    now(),
    '', '', '', '', '', '', '', '', 0, false, false,
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Riya Resident"}'::jsonb,
    now(),
    now()
  )
  on conflict (id) do update
  set
    encrypted_password = excluded.encrypted_password,
    email_confirmed_at = excluded.email_confirmed_at,
    confirmation_token = excluded.confirmation_token,
    recovery_token = excluded.recovery_token,
    email_change_token_new = excluded.email_change_token_new,
    email_change = excluded.email_change,
    email_change_token_current = excluded.email_change_token_current,
    phone_change = excluded.phone_change,
    phone_change_token = excluded.phone_change_token,
    reauthentication_token = excluded.reauthentication_token,
    email_change_confirm_status = excluded.email_change_confirm_status,
    is_sso_user = excluded.is_sso_user,
    is_anonymous = excluded.is_anonymous,
    raw_app_meta_data = excluded.raw_app_meta_data,
    raw_user_meta_data = excluded.raw_user_meta_data,
    updated_at = now();

  select id into v_resident_two_user_id from auth.users where email = 'resident2@portl';
  v_resident_two_user_id := coalesce(v_resident_two_user_id, public.uuid_v7());

  insert into auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    email_change_token_current,
    phone_change,
    phone_change_token,
    reauthentication_token,
    email_change_confirm_status,
    is_sso_user,
    is_anonymous,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  ) values (
    v_resident_two_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'resident2@portl',
    extensions.crypt(v_password, extensions.gen_salt('bf')),
    now(),
    '', '', '', '', '', '', '', '', 0, false, false,
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Kabir Resident"}'::jsonb,
    now(),
    now()
  )
  on conflict (id) do update
  set
    encrypted_password = excluded.encrypted_password,
    email_confirmed_at = excluded.email_confirmed_at,
    confirmation_token = excluded.confirmation_token,
    recovery_token = excluded.recovery_token,
    email_change_token_new = excluded.email_change_token_new,
    email_change = excluded.email_change,
    email_change_token_current = excluded.email_change_token_current,
    phone_change = excluded.phone_change,
    phone_change_token = excluded.phone_change_token,
    reauthentication_token = excluded.reauthentication_token,
    email_change_confirm_status = excluded.email_change_confirm_status,
    is_sso_user = excluded.is_sso_user,
    is_anonymous = excluded.is_anonymous,
    raw_app_meta_data = excluded.raw_app_meta_data,
    raw_user_meta_data = excluded.raw_user_meta_data,
    updated_at = now();

  insert into auth.identities (
    provider_id,
    user_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  )
  select
    seeded.user_id::text,
    seeded.user_id,
    jsonb_build_object(
      'sub', seeded.user_id::text,
      'email', seeded.email,
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    now(),
    now(),
    now()
  from (
    values
      (v_super_admin_user_id, 'superadmin@portl'),
      (v_admin_user_id, 'admin@portl'),
      (v_guard_user_id, 'guard@portl'),
      (v_resident_user_id, 'resident@portl'),
      (v_resident_two_user_id, 'resident2@portl')
  ) as seeded(user_id, email)
  on conflict (provider_id, provider) do update
  set
    user_id = excluded.user_id,
    identity_data = excluded.identity_data,
    last_sign_in_at = excluded.last_sign_in_at,
    updated_at = excluded.updated_at;

  insert into public.profiles (id, full_name, phone)
  values
    (v_super_admin_user_id, 'Samira Super Admin', '+919000000100'),
    (v_admin_user_id, 'Aarav Admin', '+919000000101'),
    (v_guard_user_id, 'Gopal Guard', '+919000000102'),
    (v_resident_user_id, 'Riya Resident', '+919000000103'),
    (v_resident_two_user_id, 'Kabir Resident', '+919000000104')
  on conflict (id) do update
  set
    full_name = excluded.full_name,
    phone = excluded.phone,
    updated_at = now();

  insert into public.platform_admins (user_id)
  values (v_super_admin_user_id)
  on conflict (user_id) do nothing;

  insert into public.societies (name, address, city)
  select 'Portl Heights', '42 Lake View Road', 'Bengaluru'
  where not exists (
    select 1 from public.societies where name = 'Portl Heights'
  );

  select id into v_society_id from public.societies where name = 'Portl Heights';

  insert into public.towers (society_id, name)
  values
    (v_society_id, 'A Block'),
    (v_society_id, 'B Block')
  on conflict (society_id, name) do update
  set name = excluded.name;

  select id into v_tower_a_id from public.towers where society_id = v_society_id and name = 'A Block';
  select id into v_tower_b_id from public.towers where society_id = v_society_id and name = 'B Block';

  insert into public.flats (society_id, tower_id, flat_number, floor_number)
  values
    (v_society_id, v_tower_a_id, 'A-1201', 12),
    (v_society_id, v_tower_a_id, 'A-804', 8),
    (v_society_id, v_tower_b_id, 'B-302', 3)
  on conflict (tower_id, flat_number) do update
  set
    society_id = excluded.society_id,
    floor_number = excluded.floor_number;

  select id into v_flat_a1201_id from public.flats where tower_id = v_tower_a_id and flat_number = 'A-1201';
  select id into v_flat_a804_id from public.flats where tower_id = v_tower_a_id and flat_number = 'A-804';
  select id into v_flat_b302_id from public.flats where tower_id = v_tower_b_id and flat_number = 'B-302';

  insert into public.gates (society_id, name, gate_type, is_active)
  values
    (v_society_id, 'Main Gate', 'main', true),
    (v_society_id, 'Service Gate', 'service', true)
  on conflict (society_id, name) do update
  set
    gate_type = excluded.gate_type,
    is_active = excluded.is_active;

  select id into v_main_gate_id from public.gates where society_id = v_society_id and name = 'Main Gate';
  select id into v_service_gate_id from public.gates where society_id = v_society_id and name = 'Service Gate';

  insert into public.society_memberships (society_id, user_id, role, status)
  values
    (v_society_id, v_admin_user_id, 'admin', 'active'),
    (v_society_id, v_guard_user_id, 'staff', 'active'),
    (v_society_id, v_resident_user_id, 'resident', 'active'),
    (v_society_id, v_resident_two_user_id, 'resident', 'active')
  on conflict (society_id, user_id) do update
  set
    role = excluded.role,
    status = excluded.status,
    updated_at = now();

  select id into v_admin_membership_id from public.society_memberships where society_id = v_society_id and user_id = v_admin_user_id;
  select id into v_guard_membership_id from public.society_memberships where society_id = v_society_id and user_id = v_guard_user_id;
  select id into v_resident_membership_id from public.society_memberships where society_id = v_society_id and user_id = v_resident_user_id;
  select id into v_resident_two_membership_id from public.society_memberships where society_id = v_society_id and user_id = v_resident_two_user_id;

  insert into public.flat_members (
    society_id,
    flat_id,
    membership_id,
    member_type,
    is_primary,
    can_approve_visitors,
    can_book_amenities,
    move_in_date
  ) values
    (v_society_id, v_flat_a1201_id, v_resident_membership_id, 'owner', true, true, true, current_date - interval '400 days'),
    (v_society_id, v_flat_a804_id, v_resident_two_membership_id, 'tenant', true, true, true, current_date - interval '120 days')
  on conflict (flat_id, membership_id) do update
  set
    member_type = excluded.member_type,
    is_primary = excluded.is_primary,
    can_approve_visitors = excluded.can_approve_visitors,
    can_book_amenities = excluded.can_book_amenities,
    move_in_date = excluded.move_in_date;

  insert into public.staff_members (society_id, membership_id, name, staff_type, phone, shift_label, is_active)
  values (v_society_id, v_guard_membership_id, 'Gopal Guard', 'guard', '+919000000102', '6 AM - 2 PM', true)
  on conflict (membership_id) do update
  set
    staff_type = excluded.staff_type,
    name = excluded.name,
    phone = excluded.phone,
    shift_label = excluded.shift_label,
    is_active = excluded.is_active;

  insert into public.staff_members (society_id, name, staff_type, phone, shift_label, is_active)
  select v_society_id, 'Manoj Kumar', 'Electrician', '+919100000001', '9 AM - 6 PM', true
  where not exists (
    select 1 from public.staff_members where society_id = v_society_id and name = 'Manoj Kumar'
  );

  insert into public.staff_members (society_id, name, staff_type, phone, shift_label, is_active)
  select v_society_id, 'Sana Sheikh', 'Facility Manager', '+919100000002', '10 AM - 7 PM', true
  where not exists (
    select 1 from public.staff_members where society_id = v_society_id and name = 'Sana Sheikh'
  );

  update public.staff_members
  set staff_type = 'Electrician', phone = '+919100000001', shift_label = '9 AM - 6 PM', is_active = true
  where society_id = v_society_id and name = 'Manoj Kumar';

  update public.staff_members
  set staff_type = 'Facility Manager', phone = '+919100000002', shift_label = '10 AM - 7 PM', is_active = true
  where society_id = v_society_id and name = 'Sana Sheikh';

  insert into public.service_providers (society_id, name, category, phone, rating, is_active)
  select v_society_id, 'QuickClean Services', 'Housekeeping', '+919200000001', 4.6, true
  where not exists (
    select 1 from public.service_providers where society_id = v_society_id and name = 'QuickClean Services'
  );

  insert into public.service_providers (society_id, name, category, phone, rating, is_active)
  select v_society_id, 'AquaFix Plumbing', 'Plumbing', '+919200000002', 4.4, true
  where not exists (
    select 1 from public.service_providers where society_id = v_society_id and name = 'AquaFix Plumbing'
  );

  insert into public.notices (society_id, created_by, title, body, is_pinned, published_at, expires_at)
  select
    v_society_id,
    v_admin_membership_id,
    'Water supply maintenance',
    'Water supply will be paused from 10 AM to 12 PM tomorrow for tank cleaning.',
    true,
    now() - interval '1 day',
    now() + interval '7 days'
  where not exists (
    select 1 from public.notices where society_id = v_society_id and title = 'Water supply maintenance'
  );

  insert into public.notices (society_id, created_by, title, body, is_pinned, published_at, expires_at)
  select
    v_society_id,
    v_admin_membership_id,
    'Weekend community meet',
    'Residents are invited to the clubhouse on Saturday evening.',
    false,
    now(),
    now() + interval '14 days'
  where not exists (
    select 1 from public.notices where society_id = v_society_id and title = 'Weekend community meet'
  );

  insert into public.polls (society_id, created_by, question, is_active, closes_at)
  select
    v_society_id,
    v_admin_membership_id,
    'Which amenity should be upgraded first?',
    true,
    now() + interval '10 days'
  where not exists (
    select 1 from public.polls where society_id = v_society_id and question = 'Which amenity should be upgraded first?'
  );

  select id into v_poll_id from public.polls where society_id = v_society_id and question = 'Which amenity should be upgraded first?';

  insert into public.poll_options (poll_id, label)
  select v_poll_id, option_label
  from (
    values ('Gym equipment'), ('Kids play area'), ('Clubhouse seating')
  ) as options(option_label)
  where not exists (
    select 1 from public.poll_options where poll_id = v_poll_id and label = options.option_label
  );

  insert into public.complaint_categories (society_id, name, is_active)
  values
    (v_society_id, 'Maintenance', true),
    (v_society_id, 'Security', true),
    (v_society_id, 'Housekeeping', true)
  on conflict (society_id, name) do update
  set is_active = excluded.is_active;

  select id into v_maintenance_category_id from public.complaint_categories where society_id = v_society_id and name = 'Maintenance';
  select id into v_housekeeping_category_id from public.complaint_categories where society_id = v_society_id and name = 'Housekeeping';

  insert into public.complaints (
    society_id,
    flat_id,
    category_id,
    created_by,
    assigned_to,
    title,
    description,
    priority,
    status
  )
  select
    v_society_id,
    v_flat_a1201_id,
    v_maintenance_category_id,
    v_resident_membership_id,
    v_admin_membership_id,
    'Lift noise on 12th floor',
    'The lift near A-1201 is making a loud sound while stopping.',
    'high',
    'in_progress'
  where not exists (
    select 1 from public.complaints where society_id = v_society_id and title = 'Lift noise on 12th floor'
  );

  insert into public.complaints (
    society_id,
    flat_id,
    category_id,
    created_by,
    title,
    description,
    priority,
    status
  )
  select
    v_society_id,
    v_flat_a804_id,
    v_housekeeping_category_id,
    v_resident_two_membership_id,
    'Lobby cleaning request',
    'The A Block lobby needs additional cleaning after yesterday evening.',
    'medium',
    'open'
  where not exists (
    select 1 from public.complaints where society_id = v_society_id and title = 'Lobby cleaning request'
  );

  insert into public.amenities (society_id, name, description, location, capacity, booking_fee, is_active)
  select v_society_id, 'Clubhouse', 'Indoor events and community gatherings.', 'Ground Floor', 40, 500, true
  where not exists (
    select 1 from public.amenities where society_id = v_society_id and name = 'Clubhouse'
  );

  insert into public.amenities (society_id, name, description, location, capacity, booking_fee, is_active)
  select v_society_id, 'Badminton Court', 'Synthetic court beside B Block.', 'Sports Zone', 4, 100, true
  where not exists (
    select 1 from public.amenities where society_id = v_society_id and name = 'Badminton Court'
  );

  select id into v_clubhouse_id from public.amenities where society_id = v_society_id and name = 'Clubhouse';
  select id into v_badminton_id from public.amenities where society_id = v_society_id and name = 'Badminton Court';

  insert into public.amenity_slots (amenity_id, day_of_week, start_time, end_time, is_active)
  values
    (v_clubhouse_id, 6, '18:00', '21:00', true),
    (v_badminton_id, 0, '07:00', '08:00', true),
    (v_badminton_id, 6, '07:00', '08:00', true)
  on conflict (amenity_id, day_of_week, start_time, end_time) do update
  set is_active = excluded.is_active;

  insert into public.maintenance_dues (society_id, flat_id, title, amount, due_date, status)
  select v_society_id, v_flat_a1201_id, 'July 2026 Maintenance', 4500, date '2026-07-31', 'unpaid'
  where not exists (
    select 1 from public.maintenance_dues
    where society_id = v_society_id and flat_id = v_flat_a1201_id and title = 'July 2026 Maintenance'
  );

  insert into public.maintenance_dues (society_id, flat_id, title, amount, due_date, status)
  select v_society_id, v_flat_a804_id, 'July 2026 Maintenance', 4200, date '2026-07-31', 'unpaid'
  where not exists (
    select 1 from public.maintenance_dues
    where society_id = v_society_id and flat_id = v_flat_a804_id and title = 'July 2026 Maintenance'
  );

  insert into public.visitors (society_id, full_name, phone, vehicle_number, visitor_type, company_name)
  select v_society_id, 'Nikhil Delivery', '+919300000001', 'KA01AB1234', 'delivery', 'Zepto'
  where not exists (
    select 1 from public.visitors where society_id = v_society_id and full_name = 'Nikhil Delivery'
  );

  insert into public.visitors (society_id, full_name, phone, vehicle_number, visitor_type, company_name)
  select v_society_id, 'Meera Guest', '+919300000002', null, 'guest', null
  where not exists (
    select 1 from public.visitors where society_id = v_society_id and full_name = 'Meera Guest'
  );

  insert into public.visitors (society_id, full_name, phone, vehicle_number, visitor_type, company_name)
  select v_society_id, 'Ola Cab', '+919300000003', 'KA05CD4567', 'cab', 'Ola'
  where not exists (
    select 1 from public.visitors where society_id = v_society_id and full_name = 'Ola Cab'
  );

  select id into v_delivery_visitor_id from public.visitors where society_id = v_society_id and full_name = 'Nikhil Delivery';
  select id into v_guest_visitor_id from public.visitors where society_id = v_society_id and full_name = 'Meera Guest';
  select id into v_cab_visitor_id from public.visitors where society_id = v_society_id and full_name = 'Ola Cab';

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
  )
  select
    v_society_id,
    v_delivery_visitor_id,
    v_flat_a1201_id,
    v_guard_membership_id,
    'guard_request',
    'pending',
    'Grocery delivery',
    now(),
    now(),
    now() + interval '2 hours'
  where not exists (
    select 1 from public.visitor_requests
    where society_id = v_society_id and visitor_id = v_delivery_visitor_id and status = 'pending'
  );

  select id into v_pending_request_id
  from public.visitor_requests
  where society_id = v_society_id and visitor_id = v_delivery_visitor_id and status = 'pending'
  order by created_at desc
  limit 1;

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
    valid_until,
    decided_by,
    decided_at
  )
  select
    v_society_id,
    v_guest_visitor_id,
    v_flat_a1201_id,
    v_resident_membership_id,
    'resident_preapproval',
    'approved',
    'Dinner guest',
    now() + interval '1 hour',
    now(),
    now() + interval '8 hours',
    v_resident_membership_id,
    now()
  where not exists (
    select 1 from public.visitor_requests
    where society_id = v_society_id and visitor_id = v_guest_visitor_id and request_source = 'resident_preapproval'
  );

  select id into v_preapproved_request_id
  from public.visitor_requests
  where society_id = v_society_id and visitor_id = v_guest_visitor_id and request_source = 'resident_preapproval'
  order by created_at desc
  limit 1;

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
    valid_until,
    decided_by,
    decided_at
  )
  select
    v_society_id,
    v_cab_visitor_id,
    v_flat_a804_id,
    v_guard_membership_id,
    'guard_request',
    'approved',
    'Cab pickup',
    now() - interval '45 minutes',
    now() - interval '45 minutes',
    now() + interval '1 hour',
    v_resident_two_membership_id,
    now() - interval '40 minutes'
  where not exists (
    select 1 from public.visitor_requests
    where society_id = v_society_id and visitor_id = v_cab_visitor_id and purpose = 'Cab pickup'
  );

  select id into v_approved_request_id
  from public.visitor_requests
  where society_id = v_society_id and visitor_id = v_cab_visitor_id and purpose = 'Cab pickup'
  order by created_at desc
  limit 1;

  insert into public.visit_entries (
    society_id,
    visitor_request_id,
    visitor_id,
    flat_id,
    entry_gate_id,
    entered_by,
    entered_at,
    entry_method,
    notes
  )
  select
    v_society_id,
    v_approved_request_id,
    v_cab_visitor_id,
    v_flat_a804_id,
    v_main_gate_id,
    v_guard_membership_id,
    now() - interval '35 minutes',
    'approved_request',
    'Cab waiting near lobby'
  where not exists (
    select 1 from public.visit_entries where visitor_request_id = v_approved_request_id
  );

  insert into public.notifications (
    society_id,
    user_id,
    title,
    body,
    notification_type,
    data,
    entity_type,
    entity_id,
    delivery_status
  )
  select
    v_society_id,
    v_resident_user_id,
    'Visitor approval needed',
    'Nikhil Delivery is waiting at Main Gate',
    'visitor_request',
    jsonb_build_object('screen', 'visitor-request', 'visitorRequestId', v_pending_request_id),
    'visitor_request',
    v_pending_request_id,
    'pending'
  where not exists (
    select 1 from public.notifications
    where user_id = v_resident_user_id and entity_id = v_pending_request_id
  );
end;
$$;
