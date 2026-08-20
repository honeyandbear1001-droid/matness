-- MATNESS Founding Partner Program — dealer accounts, tier pricing and
-- order attribution (Neon). Additive only: every statement is safe to run
-- against a live database with existing orders, and nothing here backfills or
-- rewrites an existing row.
--
-- Run once, after neon/schema.sql.

/* ---------------------------------------------------------------------------
 * Dealers
 * A dealer IS an ordinary account (neon_auth."user") with a dealer record
 * attached — exactly the pattern public.profiles already uses. Dealer identity
 * deliberately does NOT live in neon_auth: @neondatabase/auth is 0.4.2-beta and
 * exposes no organization/role primitives, so modelling roles there would block
 * this work on someone else's roadmap.
 * ------------------------------------------------------------------------ */
create table if not exists public.dealers (
  id uuid primary key references neon_auth."user"(id) on delete cascade,
  business_name text not null,
  contact_name text,
  contact_phone text,
  -- Tier is ASSIGNED by MATNESS, never computed from sales. The program
  -- document says status is "reviewed every 6 months" — a human decision, so a
  -- slow month must never silently demote a partner or change their pricing.
  tier text not null default 'authorized'
    check (tier in ('authorized', 'silver', 'gold', 'elite')),
  tier_assigned_at timestamptz not null default now(),
  tier_review_due_at timestamptz not null default (now() + interval '6 months'),
  status text not null default 'pending'
    check (status in ('pending', 'active', 'suspended')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists dealers_status_idx on public.dealers (status);

/* ---------------------------------------------------------------------------
 * Tier pricing
 * ONE number per tier, in basis points off the public list price.
 *
 * Why a discount and not a parallel dealer price list: public.pricing_tiers has
 * 9 rows x 3 currencies, so a dealer matrix would be 4x that to hand-maintain.
 * The first time a list price changes and the dealer rows don't, a partner gets
 * quoted wrong. One integer per tier cannot drift.
 *
 * CRITICAL: these numbers are confidential and MUST only ever be read by
 * server-side code holding DATABASE_URL. They must never be copied into the
 * Supabase pricing_tiers table, which src/lib/pricing.ts fetches with the
 * PUBLIC anon key — anything in that table is readable by anyone.
 *
 * Values below are placeholders. TODO(client): confirm the real dealer
 * discounts with Jessie before onboarding a partner.
 * ------------------------------------------------------------------------ */
create table if not exists public.dealer_tier_pricing (
  tier text primary key
    check (tier in ('authorized', 'silver', 'gold', 'elite')),
  discount_bps integer not null default 0
    check (discount_bps >= 0 and discount_bps <= 5000), -- hard ceiling: 50% off
  -- Sets required within the rolling 6-month window to hold this tier. Drives
  -- the dashboard's "progress to next tier", not any automatic promotion.
  sets_required integer not null default 0,
  label text not null,
  sort_order integer not null default 0
);

insert into public.dealer_tier_pricing (tier, discount_bps, sets_required, label, sort_order)
values
  ('authorized',  500,  0, 'Authorized Partner', 1),
  ('silver',     1000, 15, 'Silver Partner',     2),
  ('gold',       1500, 30, 'Gold Partner',       3),
  ('elite',      2000, 50, 'Elite Partner',      4)
on conflict (tier) do nothing;

/* ---------------------------------------------------------------------------
 * Order attribution
 * All nullable: every existing order row and every future retail order stays
 * valid with these left null. No backfill required.
 *
 * dealer_tier and dealer_discount_bps are SNAPSHOTS taken at purchase time, so
 * a later tier change never rewrites the commercial history of a past order.
 * ------------------------------------------------------------------------ */
alter table public.orders
  add column if not exists dealer_id uuid references public.dealers(id) on delete set null,
  add column if not exists dealer_tier text,
  add column if not exists dealer_discount_bps integer,
  -- How many mat SETS this order represents, for tier progress. One set = one
  -- vehicle's mats; a boot mat on its own is not a set. Computed at webhook
  -- time (see setCountForSession in src/lib/dealers.ts) because public.orders
  -- .items is untyped jsonb and the rule is not derivable from it later.
  add column if not exists set_count integer not null default 0;

-- The dashboard's only hot query: sets for one dealer in the last 180 days.
create index if not exists orders_dealer_id_created_at_idx
  on public.orders (dealer_id, created_at desc)
  where dealer_id is not null;

/* ---------------------------------------------------------------------------
 * Confirmation gate (added 2026-08-20)
 * The discount_bps values seeded above are PLACEHOLDERS invented to make the
 * tier machinery testable. Until MATNESS confirms the real commercial terms,
 * an unconfirmed tier must not be able to discount a live order — otherwise a
 * made-up number silently sets a partner's price.
 *
 * discountBpsForTier() returns 0 for any tier where confirmed = false, so an
 * active dealer simply pays list price until someone signs the terms off:
 *
 *   update public.dealer_tier_pricing
 *      set discount_bps = <real value>, confirmed = true
 *    where tier = 'gold';
 * ------------------------------------------------------------------------ */
alter table public.dealer_tier_pricing
  add column if not exists confirmed boolean not null default false;
