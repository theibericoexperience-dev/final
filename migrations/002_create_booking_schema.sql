-- Migration: bookings, availability, holds, payments
create extension if not exists "pgcrypto";

create table if not exists public.availability (
  id uuid primary key default gen_random_uuid(),
  tour_id text not null,
  date date not null,
  capacity_total int not null default 0,
  capacity_confirmed int not null default 0,
  capacity_held int not null default 0,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (tour_id, date)
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  user_id uuid references public.user_profiles(id) on delete set null,
  email text,
  tour_id text not null,
  start_date date,
  seats_requested int not null default 1,
  status text not null default 'pending',
  total_amount int not null default 0,
  currency text default 'usd',
  stripe_payment_intent_id text,
  idempotency_key text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.holds (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete cascade,
  availability_id uuid references public.availability(id) on delete cascade,
  seats_held int not null default 0,
  hold_expires_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete cascade,
  stripe_payment_intent_id text,
  amount int not null,
  currency text default 'usd',
  status text,
  raw jsonb,
  created_at timestamptz default now()
);
