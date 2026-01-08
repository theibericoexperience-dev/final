#!/usr/bin/env node
/* Simple migration runner that executes SQL files in migrations/ against the SUPABASE_SERVICE_ROLE_KEY
   Use with caution. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment. */
const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

async function run() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in env');
    process.exit(1);
  }
  const migrationsDir = path.join(__dirname, '..', 'migrations');
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    console.log('Running', file);
    const res = await fetch(url + '/rest/v1/rpc/sql', {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ sql })
    });
    if (!res.ok) {
      const text = await res.text();
      console.error('Migration failed', file, res.status, text);
      process.exit(1);
    }
    console.log('Done', file);
  }
  console.log('All migrations applied');
}

run().catch(err => { console.error(err); process.exit(1); });
