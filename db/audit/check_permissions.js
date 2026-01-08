// db/audit/check_permissions.js
// Run the read-only checks against a Postgres database. Requires environment variable DATABASE_URL.
const { Client } = require('pg');
const fs = require('fs');
async function run(){
  const conn = process.env.DATABASE_URL;
  if(!conn){
    console.error('Please set DATABASE_URL, e.g. postgres://user:pass@host:5432/postgres');
    process.exit(2);
  }
  const client = new Client({ connectionString: conn, ssl: { rejectUnauthorized: false } });
  await client.connect();
  try{
    const sql = fs.readFileSync(__dirname + '/check_permissions.sql', 'utf8');
    // split into statements on the top-level comment separators to run sequentially
    const blocks = sql.split('\n\n--').map(s=>s.trim()).filter(Boolean);
    for(const b of blocks){
      console.log('\n=== Block ===\n');
      const q = b.replace(/^--.*/,'').trim();
      if(!q) continue;
      const res = await client.query(q);
      console.log(JSON.stringify(res.rows, null, 2));
    }
  }finally{
    await client.end();
  }
}
run().catch(err=>{ console.error(err); process.exit(1); });
