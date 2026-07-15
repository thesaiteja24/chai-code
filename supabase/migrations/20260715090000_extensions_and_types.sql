create extension if not exists "pgcrypto";

create type public.user_role as enum ('resident', 'guard', 'admin');
create type public.visitor_type as enum ('guest', 'delivery', 'cab', 'service_staff');
create type public.request_status as enum ('pending', 'approved', 'rejected', 'expired', 'cancelled');
create type public.visit_source as enum ('guard_request', 'resident_preapproval', 'admin_created');
create type public.complaint_status as enum ('open', 'in_progress', 'resolved', 'closed');
create type public.booking_status as enum ('pending', 'confirmed', 'cancelled', 'completed');
create type public.payment_status as enum ('created', 'pending', 'successful', 'failed', 'refunded');
create type public.due_status as enum ('unpaid', 'paid', 'overdue');
