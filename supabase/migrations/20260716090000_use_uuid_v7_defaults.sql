create or replace function public.uuid_v7()
returns uuid
language plpgsql
volatile
as $$
declare
  v_time_ms bigint := floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_bytes bytea := extensions.gen_random_bytes(16);
  v_hex text;
begin
  v_bytes := set_byte(v_bytes, 0, ((v_time_ms >> 40) & 255)::int);
  v_bytes := set_byte(v_bytes, 1, ((v_time_ms >> 32) & 255)::int);
  v_bytes := set_byte(v_bytes, 2, ((v_time_ms >> 24) & 255)::int);
  v_bytes := set_byte(v_bytes, 3, ((v_time_ms >> 16) & 255)::int);
  v_bytes := set_byte(v_bytes, 4, ((v_time_ms >> 8) & 255)::int);
  v_bytes := set_byte(v_bytes, 5, (v_time_ms & 255)::int);
  v_bytes := set_byte(v_bytes, 6, (112 | (get_byte(v_bytes, 6) & 15))::int);
  v_bytes := set_byte(v_bytes, 8, (128 | (get_byte(v_bytes, 8) & 63))::int);

  v_hex := encode(v_bytes, 'hex');

  return (
    substr(v_hex, 1, 8) || '-' ||
    substr(v_hex, 9, 4) || '-' ||
    substr(v_hex, 13, 4) || '-' ||
    substr(v_hex, 17, 4) || '-' ||
    substr(v_hex, 21, 12)
  )::uuid;
end;
$$;

alter table public.societies alter column id set default public.uuid_v7();
alter table public.society_memberships alter column id set default public.uuid_v7();
alter table public.towers alter column id set default public.uuid_v7();
alter table public.flats alter column id set default public.uuid_v7();
alter table public.flat_members alter column id set default public.uuid_v7();
alter table public.gates alter column id set default public.uuid_v7();
alter table public.visitors alter column id set default public.uuid_v7();
alter table public.visitor_requests alter column id set default public.uuid_v7();
alter table public.visitor_request_responses alter column id set default public.uuid_v7();
alter table public.visit_entries alter column id set default public.uuid_v7();
alter table public.push_devices alter column id set default public.uuid_v7();
alter table public.notifications alter column id set default public.uuid_v7();
alter table public.staff_members alter column id set default public.uuid_v7();
alter table public.service_providers alter column id set default public.uuid_v7();
alter table public.notices alter column id set default public.uuid_v7();
alter table public.notice_attachments alter column id set default public.uuid_v7();
alter table public.polls alter column id set default public.uuid_v7();
alter table public.poll_options alter column id set default public.uuid_v7();
alter table public.poll_votes alter column id set default public.uuid_v7();
alter table public.complaint_categories alter column id set default public.uuid_v7();
alter table public.complaints alter column id set default public.uuid_v7();
alter table public.complaint_messages alter column id set default public.uuid_v7();
alter table public.complaint_status_history alter column id set default public.uuid_v7();
alter table public.amenities alter column id set default public.uuid_v7();
alter table public.amenity_slots alter column id set default public.uuid_v7();
alter table public.amenity_bookings alter column id set default public.uuid_v7();
alter table public.maintenance_dues alter column id set default public.uuid_v7();
alter table public.payments alter column id set default public.uuid_v7();
alter table public.audit_logs alter column id set default public.uuid_v7();
