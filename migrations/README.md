Migrations
-----------

This folder contains idempotent SQL migration files. The project intentionally avoids executing DDL automatically against the production DB without explicit approval.

To apply migrations manually using psql or Supabase SQL Editor:

# Using psql (example):
# PGPASSWORD='<pass>' psql 'postgres://postgres:<pass>@<host>:5432/postgres' -f migrations/001_create_user_profiles.sql

# Or open each file in Supabase SQL Editor and run sequentially in numeric order.

Files:
- 001_create_user_profiles.sql
- 001_add_user_profile_columns.sql
- 002_create_webhook_and_jobs.sql
- 002_create_booking_schema.sql
- 003_create_notifications_and_tokens.sql
- 004_upsert_user_profile_proc.sql

Important: The repo also includes `db/policies/*.sql` and `db/audit/permissions.sql` which harden schema permissions and should be applied in a controlled manner.
