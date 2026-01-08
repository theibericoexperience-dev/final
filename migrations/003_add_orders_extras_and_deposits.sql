-- Migration: add extras (jsonb) and deposit columns to orders
-- Safe to run multiple times (uses IF NOT EXISTS)

BEGIN;

ALTER TABLE IF EXISTS public.orders
  ADD COLUMN IF NOT EXISTS per_person_deposit_usd integer DEFAULT 0;

ALTER TABLE IF EXISTS public.orders
  ADD COLUMN IF NOT EXISTS deposit_total_usd integer DEFAULT 0;

ALTER TABLE IF EXISTS public.orders
  ADD COLUMN IF NOT EXISTS extras jsonb DEFAULT '{}'::jsonb;

-- Backfill existing rows to avoid nulls
UPDATE public.orders SET per_person_deposit_usd = 0 WHERE per_person_deposit_usd IS NULL;
UPDATE public.orders SET deposit_total_usd = 0 WHERE deposit_total_usd IS NULL;
UPDATE public.orders SET extras = '{}'::jsonb WHERE extras IS NULL;

COMMIT;

-- Note: apply this migration in your Supabase SQL editor or via psql connected to the
-- project's Postgres endpoint. This file is a convenience for tracking schema changes.
