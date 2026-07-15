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
