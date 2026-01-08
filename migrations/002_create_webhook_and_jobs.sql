-- 002_create_webhook_and_jobs.sql
BEGIN;

-- webhook_events: store raw provider webhook events for audit and idempotency
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id bigserial PRIMARY KEY,
  event_id text UNIQUE NOT NULL,
  provider text NOT NULL,
  payload jsonb NOT NULL,
  received_at timestamptz DEFAULT now(),
  processed boolean DEFAULT false,
  processed_at timestamptz,
  result jsonb
);

-- job_queue: a simple Postgres-backed job queue
CREATE TABLE IF NOT EXISTS public.job_queue (
  id bigserial PRIMARY KEY,
  type text NOT NULL,
  payload jsonb NOT NULL,
  state text NOT NULL DEFAULT 'pending', -- pending | in_progress | done | failed
  attempt integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 5,
  run_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  started_at timestamptz,
  finished_at timestamptz,
  last_error text
);

CREATE INDEX IF NOT EXISTS idx_job_queue_state_runat ON public.job_queue (state, run_at);

-- holds: temporary reservations
CREATE TABLE IF NOT EXISTS public.holds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NULL,
  tour_id uuid NULL,
  user_id uuid NULL,
  qty integer NOT NULL,
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL,
  status text DEFAULT 'active' -- active | released | expired
);

CREATE INDEX IF NOT EXISTS idx_holds_expires ON public.holds (expires_at);

COMMIT;
