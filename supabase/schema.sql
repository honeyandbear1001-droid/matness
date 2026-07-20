-- MATNESS accounts + orders schema.
-- Run once in the NEW Supabase project's SQL editor (Dashboard -> SQL Editor).
-- This is a different project from the legacy matness.co pricing project —
-- do not run this against that one.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  phone text,
  shipping_address jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
-- No policies defined on purpose: RLS default-denies anon/authenticated
-- access via PostgREST. Only the service-role key (used server-side in
-- src/lib/profiles.ts) can read or write, which bypasses RLS entirely.

create table public.orders (
  id text primary key, -- Stripe checkout session id (cs_...)
  customer_id uuid references auth.users(id) on delete set null,
  guest_email text not null,
  customer_name text,
  customer_phone text,
  status text not null default 'processing'
    check (status in ('processing', 'shipped', 'delivered', 'cancelled')),
  amount_total_cents integer not null default 0,
  currency text not null default 'myr',
  items jsonb not null default '[]'::jsonb,
  shipping jsonb,
  promo_code text,
  stripe_payment_intent_id text,
  ship_carrier text,
  ship_tracking text,
  ship_tracking_url text,
  created_at timestamptz not null default now(),
  shipped_at timestamptz,
  confirmation_email_at timestamptz
);
alter table public.orders enable row level security;
-- Same as above: no policies, service-role-only access via src/lib/orders.ts.

create index orders_customer_id_idx on public.orders (customer_id);
create index orders_guest_email_idx on public.orders (lower(guest_email));
