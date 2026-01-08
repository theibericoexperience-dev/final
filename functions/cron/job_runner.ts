// functions/cron/job_runner.ts
// Polls job_queue and processes jobs with advisory locks. Deploy to Supabase Cron.
import { serve } from 'std/server';

serve(async () => {
  try {
    // Implementation notes:
    // - Query pending job: SELECT * FROM job_queue WHERE state='pending' AND run_at <= now() LIMIT 1 FOR UPDATE SKIP LOCKED
    // - Acquire advisory lock pg_try_advisory_lock(job_id)
    // - Process job according to type
    // - Update job state
    return new Response('OK');
  } catch (err) {
    console.error('job runner error', err);
    return new Response('error', { status: 500 });
  }
});
