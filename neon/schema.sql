-- MATNESS orders + profiles schema (Neon).
-- Run once against the live database (this project's Neon Auth already
-- provides the neon_auth.* tables — never create or modify those here).

create table public.profiles (
  id uuid primary key references neon_auth."user"(id) on delete cascade,
  name text,
  phone text,
  shipping_address jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- No RLS / policies: this app never queries Postgres directly from the
-- client. Every read/write goes through server-only code (API routes,
-- Server Components) using DATABASE_URL, which is never exposed client-side.

create table public.orders (
  id text primary key, -- Stripe checkout session id (cs_...)
  customer_id uuid references neon_auth."user"(id) on delete set null,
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

create index orders_customer_id_idx on public.orders (customer_id);
create index orders_guest_email_idx on public.orders (lower(guest_email));
