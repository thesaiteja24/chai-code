# Portl Supabase Migrations

This repository currently contains the initial Portl database setup as ordered, modular Supabase migration files.

## Migration order

Supabase applies migration files lexicographically by timestamp. The current initial schema is split as:

1. `20260715090000_extensions_and_types.sql` — PostgreSQL extensions and enum types.
2. `20260715090100_identity_and_societies.sql` — profiles, societies, memberships, towers, flats, flat members and gates.
3. `20260715090200_visitor_management.sql` — visitors, visitor requests, responses, entries, push devices and notifications.
4. `20260715090300_community_modules.sql` — staff, service providers, notices, polls and complaints.
5. `20260715090400_amenities_and_payments.sql` — amenities, bookings, dues, payments and audit logs.
6. `20260715090500_indexes.sql` — indexes and partial unique indexes.
7. `20260715090600_security_helpers.sql` — society-aware RLS helper functions.
8. `20260715090700_business_functions.sql` — RPC-style workflow functions.
9. `20260715090800_rls_policies.sql` — RLS enablement and policies.
10. `20260715090900_function_permissions.sql` — function execute grants and revokes.
11. `20260715091000_auth_profile_trigger.sql` — automatic `public.profiles` creation after Supabase Auth signup.

## First-time local setup

Install the Supabase CLI, then initialize and start the local stack:

```bash
supabase init
supabase start
```

If this repository already has a `supabase/config.toml`, you do not need to run `supabase init` again.

## Apply the initial schema locally

Rebuild the local database from scratch:

```bash
supabase db reset
```

This drops the local database, reapplies all migrations in timestamp order and then runs `supabase/seed.sql` if you add one.

## First-admin bootstrap

RLS intentionally requires an existing admin membership for membership management. Create the first demo/admin data through a seed script, Supabase Dashboard or a trusted service-role backend. The bootstrap order should be:

```text
Society
→ Towers
→ Flats
→ Admin membership
→ Guard membership
→ Resident memberships
→ Flat-member mappings
```

Do not expose public client-side society creation for the initial admin path.

## Adding future migrations

After the initial schema is applied anywhere shared or deployed, do not edit already-applied migration files. Create a new migration instead:

```bash
supabase migration new add_some_feature
```

Then add the SQL change to the generated file and verify locally:

```bash
supabase db reset
```

For non-destructive local application of pending migrations, use:

```bash
supabase migration up
```
