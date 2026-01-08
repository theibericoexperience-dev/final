CREATE TABLE IF NOT EXISTS raw_events (
  id serial PRIMARY KEY,
  event_id text UNIQUE,
  event_type text,
  payload jsonb,
  received_at timestamptz DEFAULT now(),
  processed boolean DEFAULT false,
  processed_at timestamptz NULL,
  attempt_count integer DEFAULT 0,
  last_error text NULL
);
