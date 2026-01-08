-- db/audit/permissions.sql
-- Idempotent SQL to harden the audit schema: create roles, revoke PUBLIC, set grants, default privileges,
-- grant EXECUTE on functions in audit schema, and create recommended index.
-- Run this in Supabase SQL Editor (or psql as admin).

-- 1) Create non-login roles (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'audit_service_53c2') THEN
    EXECUTE 'CREATE ROLE audit_service_53c2 NOLOGIN';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'audit_reader_d906') THEN
    EXECUTE 'CREATE ROLE audit_reader_d906 NOLOGIN';
  END IF;
END$$;

-- 2) Revoke ALL on all tables in audit schema from PUBLIC
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT table_schema, table_name
    FROM information_schema.tables
    WHERE table_schema = 'audit' AND table_type = 'BASE TABLE'
  LOOP
    EXECUTE format('REVOKE ALL ON TABLE %I.%I FROM PUBLIC;', r.table_schema, r.table_name);
  END LOOP;
END$$;

-- 3) Grant minimal privileges to roles
GRANT SELECT, INSERT ON ALL TABLES IN SCHEMA audit TO audit_service_53c2;
GRANT SELECT ON ALL TABLES IN SCHEMA audit TO audit_reader_d906;

-- 4) Set default privileges for future tables created in schema audit
DO $$
BEGIN
  -- default privileges apply per-owner; this sets for current user
  EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA audit GRANT SELECT ON TABLES TO audit_reader_d906';
  EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA audit GRANT INSERT ON TABLES TO audit_service_53c2';
EXCEPTION WHEN others THEN
  RAISE NOTICE 'Could not set default privileges: %', SQLERRM;
END$$;

-- 5) Revoke EXECUTE from PUBLIC on all functions in audit schema and grant to audit_service_53c2 only
DO $$
DECLARE
  f RECORD;
  sig text;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS signature
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'audit'
  LOOP
    sig := f.signature::text;
    BEGIN
      EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC;', sig);
    EXCEPTION WHEN others THEN
      RAISE NOTICE 'Failed to revoke on %: %', sig, SQLERRM;
    END;
    BEGIN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO audit_service_53c2;', sig);
    EXCEPTION WHEN others THEN
      RAISE NOTICE 'Failed to grant execute on %: %', sig, SQLERRM;
    END;
  END LOOP;
END$$;

-- 6) Create recommended index if not exists
CREATE INDEX IF NOT EXISTS idx_user_profiles_audit_user_profile_id
  ON audit.user_profiles_audit (user_profile_id);

-- 7) Optional: lock down schema usage to roles (uncomment if you want to apply)
-- REVOKE USAGE ON SCHEMA audit FROM PUBLIC;
-- GRANT USAGE ON SCHEMA audit TO audit_service_53c2;
-- GRANT USAGE ON SCHEMA audit TO audit_reader_d906;

-- End of permissions hardening script
