# Portl Backend Schema

Portl uses Supabase Auth for identity and stores app data in `public` tables. The first schema is optimized for the hackathon MVP: visitor approvals, role dashboards, community features, and admin oversight.

## First Build Order

1. Create Supabase project.
2. Run `supabase/migrations/20260714090000_initial_portl_schema.sql` in the Supabase SQL editor or through the Supabase CLI.
3. Create three auth users for the demo.
4. Insert matching rows in `profiles` and `society_memberships` with one role per user per society:
   - `resident`
   - `guard`
   - `admin`
5. Seed one society, tower, flat, resident, guard, admin, amenity, notice, poll, staff records, and maintenance due.

## Core Entities

- `profiles`: app profile for each Supabase auth user. Identity only, not role or flat ownership.
- `society_memberships`: connects users to societies and stores one active role per society.
- `flat_members`: connects memberships to flats, including family/tenant/owner permissions.
- `societies`, `towers`, `flats`: apartment structure.
- `gates`: physical entry/exit points for guard operations.
- `visitors`: visitor identity and type.
- `visitor_requests`: approval requests and resident pre-approvals. Pre-approvals use `request_source = resident_preapproval` and are created through `create_preapproved_visit`.
- `visitor_request_responses`: approval/rejection history.
- `visit_entries`: entry and exit access sessions. A visitor is inside when `exited_at is null`.
- `notifications`: in-app notifications.
- `push_devices`: Expo push tokens per device.
- `notices`: society notice board.
- `polls`, `poll_options`, `poll_votes`: community voting.
- `complaints`, `complaint_messages`, `complaint_status_history`: resident helpdesk tickets with conversations.
- `amenities`, `amenity_slots`, `amenity_bookings`: slot-based facility booking. Each slot/date can have one active booking.
- `staff_members`, `service_providers`: guards, plumbers, electricians, cleaners, and external contacts.
- `maintenance_dues`: maintenance bills and payment status.
- `payments`: payment attempts/receipts for dues, amenities, and mocked payment flows.
- `audit_logs`: history for important product events.

## MVP Visitor Flow

1. Guard creates `visitors` row.
2. Guard calls `create_guard_visitor_request(...)`, which creates the visitor, pending request, resident notifications, and audit log.
3. Resident calls `approve_visitor_request(...)` or `reject_visitor_request(...)`.
4. Guard calls `mark_visitor_entry(...)`, which creates a `visit_entries` row.
5. Guard calls `mark_visitor_exit(...)`, which sets `exited_at`.

For pre-approved guests, the resident calls `create_preapproved_visit(...)`. The RPC creates the visitor, creates an approved request, records the approval response, and writes an audit log. The guard verifies the approved request and calls `mark_visitor_entry(...)`.

## Role Access

The migration enables Row Level Security on all tables.

- Residents can read visitor requests, dues, bookings, and complaints connected to their flats.
- Guards can create visitors, approval requests, and movement logs.
- Admins can manage society operations and read centralized data.

Sensitive transitions should go through database functions instead of direct client updates:

- `approve_visitor_request`
- `reject_visitor_request`
- `create_guard_visitor_request`
- `create_preapproved_visit`
- `mark_visitor_entry`
- `mark_visitor_exit`
- `cast_poll_vote`
- `book_amenity_slot`
- `mark_notification_read`
- `initialize_maintenance_payment`

## Frozen Decisions

- The schema is frozen for the hackathon unless implementation exposes an actual blocker.
- Use one role per user per society for the hackathon.
- Use separate demo accounts for resident, guard, and admin.
- Use RPCs for core writes: guard requests, pre-approvals, visitor decisions, entry/exit, poll voting, booking, maintenance payment initialization, and notification read state.
- Use `visit_entries.exited_at is null` to determine who is currently inside.
- Treat visitor approvals as single-use in v1.
- Use amenity slots with one active booking per slot/date.
- Keep payments as a real table, but the first app flow can use a mocked provider.
- Initialize maintenance payments from `maintenance_dues`; the client does not choose amount or success state.
- Allow only one active payment per reference.
- Store Expo push tokens in `push_devices`; actual push sending can be added after the core visitor flow.

For the hackathon, keep one demo society first. Multi-society support is already represented by `society_id`, but the app does not need complex onboarding in v1.
