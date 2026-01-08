const { Client } = require('pg');
const fs = require('fs');
(async function(){
  try{
    const sql = fs.readFileSync('./permissions.sql','utf8');
    const client = new Client({
      connectionString: 'postgres://postgres:Xolasabe14++@db.wqpyfdxbkvvzjoniguld.supabase.co:5432/postgres',
      ssl: { rejectUnauthorized: false }
    });
    await client.connect();
    console.log('Connected, running permissions.sql...');
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log('permissions.sql applied successfully.');
    const res1 = await client.query("SELECT rolname FROM pg_roles WHERE rolname LIKE 'audit_%';");
    console.log('roles:', res1.rows);
    const res2 = await client.query("SELECT indexname, tablename, schemaname FROM pg_indexes WHERE schemaname = 'audit' AND tablename = 'user_profiles_audit';");
    console.log('index:', res2.rows);
    const res3 = await client.query("SELECT table_name, privilege_type, grantee FROM information_schema.role_table_grants WHERE table_schema = 'audit' AND grantee IN ('audit_service_53c2','audit_reader_d906');");
    console.log('grants:', res3.rows);
    await client.end();
  }catch(err){
    console.error('Error:', err.message || err);
    process.exit(1);
  }
})();
