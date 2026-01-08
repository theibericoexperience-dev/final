-- db/audit/restore_example.sql
-- Example safe restore of one or more rows from audit.user_profiles_audit_backup
-- Usage: replace '<the-id>' with the id(s) you want to restore. Test on staging first.

BEGIN;

-- Example restore by id (one row)
INSERT INTO audit.user_profiles_audit (id, user_profile_id, old_data, new_data, changed_by, changed_at)
SELECT id, user_profile_id, old_data, new_data, changed_by, changed_at
FROM audit.user_profiles_audit_backup
WHERE id = '<the-id>'
ON CONFLICT (id) DO NOTHING;

-- For multiple rows, use WHERE id IN (...) or other filter

COMMIT;

-- Verification: check inserted rows
SELECT * FROM audit.user_profiles_audit WHERE id = '<the-id>';
