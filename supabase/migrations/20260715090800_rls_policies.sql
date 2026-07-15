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
