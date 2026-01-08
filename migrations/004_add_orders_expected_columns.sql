-- Migration: add expected columns to orders so the app's routes can insert
-- and update rows without causing schema-cache errors. This is safe to
-- run multiple times (uses IF NOT EXISTS). It also backfills a few fields
-- from legacy column names when present.

BEGIN;

ALTER TABLE IF EXISTS orders
  ADD COLUMN IF NOT EXISTS user_id text,
  ADD COLUMN IF NOT EXISTS type text,
  ADD COLUMN IF NOT EXISTS tour_id text,
  ADD COLUMN IF NOT EXISTS tour_title text,
  ADD COLUMN IF NOT EXISTS travelers_count integer,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS stripe_session_id text,
  ADD COLUMN IF NOT EXISTS per_person_deposit_usd integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS deposit_total_usd integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS extras jsonb DEFAULT '{}'::jsonb;

-- Backfill sensible mappings from older schema columns when available
-- (these updates are no-ops if source columns don't exist or values already set).
DO $$
BEGIN
  -- user_id <- owner_id
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='owner_id') THEN
    UPDATE orders SET user_id = owner_id WHERE (user_id IS NULL OR user_id = '') AND owner_id IS NOT NULL;
  END IF;

  -- travelers_count <- travelers
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='travelers') THEN
    UPDATE orders SET travelers_count = travelers WHERE travelers_count IS NULL AND travelers IS NOT NULL;
  END IF;

  -- tour_title <- name
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='name') THEN
    UPDATE orders SET tour_title = name WHERE (tour_title IS NULL OR tour_title = '') AND name IS NOT NULL;
  END IF;
END$$;

COMMIT;
