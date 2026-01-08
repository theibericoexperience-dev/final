-- db/audit/check_permissions.sql
-- Read-only checks to validate audit schema permissions and ACLs.

-- 1) Schema ACL items
SELECT nspname, unnest(nspacl) AS acl_item
FROM pg_namespace
WHERE nspname = 'audit' AND nspacl IS NOT NULL;

-- 2) Table ACL items for tables in audit
SELECT ns.nspname AS schema, c.relname AS table_name, unnest(c.relacl) AS acl_item
FROM pg_class c
JOIN pg_namespace ns ON c.relnamespace = ns.oid
WHERE ns.nspname = 'audit' AND c.relkind = 'r'
ORDER BY c.relname;

-- 3) Per-table boolean checks for audit roles
SELECT
  t.table_name,
  has_table_privilege('audit_service_53c2', 'audit.' || t.table_name, 'SELECT') AS svc_select,
  has_table_privilege('audit_service_53c2', 'audit.' || t.table_name, 'INSERT') AS svc_insert,
  has_table_privilege('audit_reader_d906', 'audit.' || t.table_name, 'SELECT') AS rdr_select
FROM information_schema.tables t
WHERE t.table_schema = 'audit' AND t.table_type = 'BASE TABLE'
ORDER BY t.table_name;

-- 4) Functions and who has EXECUTE
SELECT
  p.oid::regprocedure::text AS signature,
  pg_get_userbyid(p.proowner) AS owner,
  (SELECT coalesce(string_agg(pg_roles.rolname || ':' || 'EXECUTE', ', '), '')
   FROM pg_roles
   WHERE has_function_privilege(pg_roles.rolname, p.oid, 'EXECUTE')
  ) AS grantees_with_execute
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'audit'
ORDER BY signature;

-- 5) Quick sanity test: returns a row if PUBLIC has ACLs on schema/tables
WITH schema_acl AS (
  SELECT 1 FROM pg_namespace n WHERE n.nspname='audit' AND n.nspacl IS NOT NULL AND EXISTS(SELECT 1 FROM unnest(n.nspacl) a WHERE a LIKE 'public=%')
),
table_acl AS (
  SELECT 1 FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid
  WHERE n.nspname='audit' AND c.relkind='r' AND c.relacl IS NOT NULL AND EXISTS(SELECT 1 FROM unnest(c.relacl) a WHERE a LIKE 'public=%')
)
SELECT 'PUBLIC_HAS_ACL' AS problem FROM schema_acl UNION SELECT 'PUBLIC_HAS_ACL' FROM table_acl LIMIT 1;
