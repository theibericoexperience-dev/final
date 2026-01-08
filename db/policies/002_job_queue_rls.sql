-- db/policies/002_job_queue_rls.sql
-- RLS for job_queue: prevent anonymous users from reading job payloads; allow service role actions via role membership

ALTER TABLE IF EXISTS public.job_queue ENABLE ROW LEVEL SECURITY;

-- Policy: allow select only to roles that are member of audit_service_53c2 OR postgres/supabase_admin
CREATE POLICY IF NOT EXISTS job_queue_select_admin ON public.job_queue
  FOR SELECT
  USING (
    has_role(current_user, 'audit_service_53c2') OR has_role(current_user, 'postgres') OR has_role(current_user, 'supabase_admin')
  );

-- Policy: allow insert by service role or by DB owner
CREATE POLICY IF NOT EXISTS job_queue_insert_service ON public.job_queue
  FOR INSERT
  WITH CHECK ( has_role(current_user, 'audit_service_53c2') OR has_role(current_user, 'postgres') OR has_role(current_user, 'supabase_admin') );

-- Policy: allow update by job runner only (restrict by role)
CREATE POLICY IF NOT EXISTS job_queue_update_runner ON public.job_queue
  FOR UPDATE
  USING ( has_role(current_user, 'audit_service_53c2') OR has_role(current_user, 'postgres') OR has_role(current_user, 'supabase_admin') );
