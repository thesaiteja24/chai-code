update public.visitor_requests request
set status = 'expired', updated_at = now()
where request.status in ('pending', 'approved')
  and request.valid_until is not null
  and request.valid_until < now()
  and not exists (
    select 1
    from public.visit_entries entry
    where entry.visitor_request_id = request.id
  );
