revoke all on function public.approve_visitor_request(uuid, text) from public;
revoke all on function public.reject_visitor_request(uuid, text) from public;
revoke all on function public.create_preapproved_visit(
  uuid,
  text,
  text,
  public.visitor_type,
  timestamptz,
  timestamptz,
  text,
  text,
  text
) from public;
revoke all on function public.create_guard_visitor_request(
  uuid,
  text,
  text,
  public.visitor_type,
  text,
  text,
  text,
  timestamptz,
  timestamptz
) from public;
revoke all on function public.mark_visitor_entry(uuid, uuid, text) from public;
revoke all on function public.mark_visitor_exit(uuid, uuid) from public;
revoke all on function public.cast_poll_vote(uuid, uuid) from public;
revoke all on function public.book_amenity_slot(uuid, date, uuid, int) from public;
revoke all on function public.mark_notification_read(uuid) from public;
revoke all on function public.initialize_maintenance_payment(uuid) from public;

grant execute on function public.approve_visitor_request(uuid, text) to authenticated;
grant execute on function public.reject_visitor_request(uuid, text) to authenticated;
grant execute on function public.create_preapproved_visit(
  uuid,
  text,
  text,
  public.visitor_type,
  timestamptz,
  timestamptz,
  text,
  text,
  text
) to authenticated;
grant execute on function public.create_guard_visitor_request(
  uuid,
  text,
  text,
  public.visitor_type,
  text,
  text,
  text,
  timestamptz,
  timestamptz
) to authenticated;
grant execute on function public.mark_visitor_entry(uuid, uuid, text) to authenticated;
grant execute on function public.mark_visitor_exit(uuid, uuid) to authenticated;
grant execute on function public.cast_poll_vote(uuid, uuid) to authenticated;
grant execute on function public.book_amenity_slot(uuid, date, uuid, int) to authenticated;
grant execute on function public.mark_notification_read(uuid) to authenticated;
grant execute on function public.initialize_maintenance_payment(uuid) to authenticated;
