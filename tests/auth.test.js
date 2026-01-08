// Simple test: import upsert helper and verify exported function
(async ()=>{
  try{
    const mod = await import('../lib/db/upsertUserProfile');
    if(typeof mod.upsertUserProfile !== 'function') throw new Error('upsertUserProfile not a function');
    console.log('TEST OK: upsertUserProfile is a function');
    process.exit(0);
  }catch(err){
    console.error('TEST FAIL', err);
    process.exit(1);
  }
})();
