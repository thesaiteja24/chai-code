alter table public.resident_visitors
  drop constraint if exists resident_visitors_use_count_check;

alter table public.resident_visitors
  alter column use_count set default 0,
  add constraint resident_visitors_use_count_check check (use_count >= 0);

update public.resident_visitors profile
set use_count = (
  select count(*)
  from public.visitor_requests request
  join public.visitors visitor on visitor.id = request.visitor_id
  join public.visit_entries entry on entry.visitor_request_id = request.id
  where request.requested_by = profile.membership_id
    and request.destination_flat_id = profile.flat_id
    and visitor.full_name = profile.full_name
    and visitor.visitor_type = profile.visitor_type
);

create or replace function public.increment_resident_visitor_use_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.resident_visitors profile
  set use_count = use_count + 1, last_used_at = now(), updated_at = now()
  from public.visitor_requests request
  join public.visitors visitor on visitor.id = request.visitor_id
  where request.id = new.visitor_request_id
    and profile.membership_id = request.requested_by
    and profile.flat_id = request.destination_flat_id
    and profile.full_name = visitor.full_name
    and profile.visitor_type = visitor.visitor_type;
  return new;
end;
$$;

create trigger visitor_entry_updates_profile_use_count
after insert on public.visit_entries
for each row execute function public.increment_resident_visitor_use_count();
