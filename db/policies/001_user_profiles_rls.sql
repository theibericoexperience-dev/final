-- db/policies/001_user_profiles_rls.sql
-- RLS policies for user_profiles: allow users to select/update their own profile; allow audit_service to insert/select as needed

-- Enable RLS
ALTER TABLE IF EXISTS public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read their own profile (assuming JWT sub = user id or email in claim)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated_app_role') THEN
    -- create a placeholder role for documentation; actual mapping should use JWT claims & policies
    PERFORM 1;
  END IF;
END$$;

-- Policy: users can select their own profile if jwt.claims.email matches lower(email)
CREATE POLICY IF NOT EXISTS user_profiles_select_own ON public.user_profiles
  FOR SELECT
  USING ( current_setting('jwt.claims.email', true) IS NOT NULL AND lower(current_setting('jwt.claims.email', true)) = lower(email) );

-- Policy: users can update their own profile
CREATE POLICY IF NOT EXISTS user_profiles_update_own ON public.user_profiles
  FOR UPDATE
  USING ( current_setting('jwt.claims.email', true) IS NOT NULL AND lower(current_setting('jwt.claims.email', true)) = lower(email) )
  WITH CHECK ( current_setting('jwt.claims.email', true) IS NOT NULL AND lower(current_setting('jwt.claims.email', true)) = lower(email) );

-- Grant minimal usage to audit roles (these are NOLOGIN roles created by permissions.sql)
GRANT SELECT, INSERT, UPDATE ON public.user_profiles TO audit_service_53c2;
GRANT SELECT ON public.user_profiles TO audit_reader_d906;
