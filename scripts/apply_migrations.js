#!/usr/bin/env node
// scripts/apply_migrations.js
// Simple local migration runner: reads SQL files from migrations/ in lexical order
// and executes them against DATABASE_URL if provided.

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

async function main(){
  const migrationsDir = path.resolve(__dirname, '..', 'migrations');
  const files = fs.readdirSync(migrationsDir).filter(f=>f.endsWith('.sql')).sort();
  if(files.length===0){
    console.log('No migrations found in', migrationsDir);
    return;
  }
  const dry = process.argv.includes('--dry-run');
  const run = process.env.DATABASE_URL;
  console.log('Migrations to run:', files.join(', '));
  if(!run){
    console.log('\nNo DATABASE_URL found in env. Running in dry-run mode (show only).');
  }
  if(dry) console.log('\n-- dry-run specified; will not execute.');

  let client = null;
  if(run && !dry){
    client = new Client({ connectionString: run, ssl: { rejectUnauthorized: false } });
    await client.connect();
    console.log('Connected to DB.');
  }

  for(const f of files){
    const fp = path.join(migrationsDir, f);
    const sql = fs.readFileSync(fp,'utf8');
    console.log('\n---- Migration:', f, '----');
    console.log(sql.substring(0, 400).replace(/\n/g,'\n'));
    if(client){
      try{
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('COMMIT');
        console.log('Executed', f);
      }catch(err){
        console.error('Migration failed:', f, err.message || err);
        try{ await client.query('ROLLBACK'); }catch(e){}
        await client.end();
        process.exit(1);
      }
    }
  }

  if(client) await client.end();
  console.log('\nMigrations complete.');
}

main().catch(err=>{ console.error(err); process.exit(1); });
