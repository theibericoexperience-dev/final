-- Migration: create user_profiles (unified users + oauth)
create extension if not exists "pgcrypto";

create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text,
  first_name text,
  last_name text,
  password_hash text,
  provider text,
  provider_account_id text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
