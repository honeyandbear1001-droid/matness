// src/lib/dealers.ts
/* Dealer accounts, tier pricing and sales aggregation.
 *
 * SERVER-ONLY. Never import this from a client component. Dealer discounts are
 * confidential commercial terms — they must not reach the browser except as an
 * already-applied price for the signed-in dealer's own tier.
 */

import { neon } from "@neondatabase/serverless";
import type { StripeSession } from "@/lib/stripe";

export type DealerTier = "authorized" | "silver" | "gold" | "elite";
export type DealerStatus = "pending" | "active" | "suspended";

export type DealerRow = {
  id: string;
  business_name: string;
  contact_name: string | null;
  contact_phone: string | null;
  tier: DealerTier;
  tier_assigned_at: string;
  tier_review_due_at: string;
  status: DealerStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type TierPricing = {
  tier: DealerTier;
  discount_bps: number;
  sets_required: number;
  label: string;
  sort_order: number;
  /** False until MATNESS signs off the real commercial terms. An unconfirmed
   *  tier never discounts — see discountBpsForTier. */
  confirmed: boolean;
};

/** A dealer row joined with the email of its underlying account, for /admin. */
export type DealerWithEmail = DealerRow & {
  email: string | null;
  sets_180d: number;
  lifetime_sets: number;
};

/** The rolling window the program document defines: "within 6 months". */
export const ROLLING_WINDOW_DAYS = 180;

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return neon(url);
}

export function dealersConfigured(): boolean {
  return !!process.env.DATABASE_URL;
}

/* ---------------------------------------------------------------------------
 *  Reads
 * ------------------------------------------------------------------------ */

/** The dealer record for a signed-in account, or null if this user is not a
 *  dealer. `userId` MUST come from a verified session, never from client input. */
export async function getDealerForUser(userId: string): Promise<DealerRow | null> {
  const sql = db();
  if (!sql || !userId) return null;
  try {
    const rows = await sql`
      select * from public.dealers where id = ${userId} limit 1
    `;
    return (rows[0] as DealerRow | undefined) ?? null;
  } catch {
    return null;
  }
}

/** An ACTIVE dealer only. This is the gate for dealer pricing — a pending or
 *  suspended partner pays list price like anyone else. */
export async function getActiveDealerForUser(userId: string): Promise<DealerRow | null> {
  const dealer = await getDealerForUser(userId);
  return dealer && dealer.status === "active" ? dealer : null;
}

export async function listTierPricing(): Promise<TierPricing[]> {
  const sql = db();
  if (!sql) return [];
  try {
    const rows = await sql`
      select * from public.dealer_tier_pricing order by sort_order
    `;
    return rows as TierPricing[];
  } catch {
    return [];
  }
}

/** Discount in basis points for a tier.
 *
 *  Returns 0 unless the tier is explicitly CONFIRMED. The seeded discounts are
 *  placeholders, and a made-up number must never be what sets a real partner's
 *  price — so an unconfirmed tier quietly bills at list until someone signs the
 *  terms off in the database.
 *
 *  Also returns 0 on any failure. Failing CLOSED is the safe direction: a dealer
 *  sees a price that is too high and tells us, rather than the business silently
 *  giving away margin. */
export async function discountBpsForTier(tier: DealerTier): Promise<number> {
  const sql = db();
  if (!sql) return 0;
  try {
    const rows = await sql`
      select discount_bps, confirmed from public.dealer_tier_pricing
      where tier = ${tier} limit 1
    `;
    const row = rows[0] as { discount_bps: number; confirmed: boolean } | undefined;
    if (!row || !row.confirmed) return 0;
    const bps = row.discount_bps;
    return typeof bps === "number" && bps >= 0 && bps <= 5000 ? bps : 0;
  } catch {
    return 0;
  }
}

/** True when every tier's commercial terms have been signed off. Drives the
 *  warning on /admin/dealers. */
export async function allTiersConfirmed(): Promise<boolean> {
  const pricing = await listTierPricing();
  return pricing.length > 0 && pricing.every((p) => p.confirmed);
}

/* ---------------------------------------------------------------------------
 *  Pricing
 * ------------------------------------------------------------------------ */

/** Re-exported from pricing.ts so the dealer configurator (client) and the
 *  checkout route (server) round identically. See the note there. */
export { applyDiscount } from "@/lib/pricing";

/* ---------------------------------------------------------------------------
 *  Sales aggregation
 * ------------------------------------------------------------------------ */

export type DealerSales = {
  sets180d: number;
  lifetimeSets: number;
  orders180d: number;
  lifetimeOrders: number;
  windowStart: string; // ISO
};

/** Rolling-window and lifetime totals for one dealer. A single indexed scan —
 *  at MATNESS's order volume this needs no rollup table or materialized view. */
export async function getDealerSales(dealerId: string): Promise<DealerSales> {
  const windowStart = new Date(Date.now() - ROLLING_WINDOW_DAYS * 86400_000).toISOString();
  const empty: DealerSales = {
    sets180d: 0,
    lifetimeSets: 0,
    orders180d: 0,
    lifetimeOrders: 0,
    windowStart,
  };
  const sql = db();
  if (!sql || !dealerId) return empty;
  try {
    const rows = await sql`
      select
        coalesce(sum(set_count) filter (where created_at >= ${windowStart}), 0) as sets_180d,
        coalesce(sum(set_count), 0) as lifetime_sets,
        count(*) filter (where created_at >= ${windowStart}) as orders_180d,
        count(*) as lifetime_orders
      from public.orders
      where dealer_id = ${dealerId}
        and status <> 'cancelled'
    `;
    const r = rows[0] as Record<string, string | number> | undefined;
    if (!r) return empty;
    return {
      sets180d: Number(r.sets_180d ?? 0),
      lifetimeSets: Number(r.lifetime_sets ?? 0),
      orders180d: Number(r.orders_180d ?? 0),
      lifetimeOrders: Number(r.lifetime_orders ?? 0),
      windowStart,
    };
  } catch {
    return empty;
  }
}

/** Progress toward the next tier up. Returns null at the top tier. */
export function nextTierProgress(
  tier: DealerTier,
  sets180d: number,
  pricing: TierPricing[]
): { next: TierPricing; remaining: number; pct: number } | null {
  const ordered = [...pricing].sort((a, b) => a.sort_order - b.sort_order);
  const idx = ordered.findIndex((p) => p.tier === tier);
  const next = idx >= 0 ? ordered[idx + 1] : undefined;
  if (!next) return null;
  const remaining = Math.max(0, next.sets_required - sets180d);
  const pct = next.sets_required > 0
    ? Math.min(100, Math.round((sets180d / next.sets_required) * 100))
    : 100;
  return { next, remaining, pct };
}

/* ---------------------------------------------------------------------------
 *  Set counting
 * ------------------------------------------------------------------------ */

/** One set = one vehicle's mats. A boot mat ordered on its own is NOT a set.
 *
 *  The rule lives in this one function on purpose: if the commercial definition
 *  changes, that is an edit here, not a migration.
 *
 *  Counted at CHECKOUT time, from the priced cart, because that is the only
 *  place the per-line coverage is reliably available — getCheckoutSession()
 *  expands `line_items` but not `line_items.data.price.product`, so the
 *  webhook sees line descriptions, not the structured coverage field. */
export function setCountForItems(items: Array<{ coverage: string; qty?: number }>): number {
  let sets = 0;
  for (const it of items) {
    // "front_rear" and "all" both include the vehicle's mats; "boot" does not.
    if (it.coverage === "boot") continue;
    sets += Math.max(1, it.qty ?? 1);
  }
  return sets;
}

/** Read the set count back off a completed session. /api/checkout stamps it
 *  into session metadata (see setCountForItems); anything else means the order
 *  predates dealer attribution, which correctly counts as 0. */
export function setCountForSession(session: StripeSession): number {
  const raw = session.metadata?.set_count;
  const n = raw ? Number(raw) : 0;
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

/** Dealer attribution stamped onto a session at checkout time. */
export function dealerMetaForSession(session: StripeSession): {
  dealerId: string | null;
  tier: string | null;
  discountBps: number | null;
} {
  const m = session.metadata ?? {};
  const bps = m.dealer_discount_bps ? Number(m.dealer_discount_bps) : NaN;
  return {
    dealerId: m.dealer_id || null,
    tier: m.dealer_tier || null,
    discountBps: Number.isFinite(bps) ? bps : null,
  };
}

/* ---------------------------------------------------------------------------
 *  Admin writes
 * ------------------------------------------------------------------------ */

/** Attach a dealer record to an EXISTING account, looked up by email. Returns
 *  a reason string on failure so /admin can show something actionable. */
export async function createDealer(input: {
  email: string;
  businessName: string;
  contactName?: string;
  contactPhone?: string;
  tier?: DealerTier;
  status?: DealerStatus;
  notes?: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const sql = db();
  if (!sql) return { ok: false, error: "Database not configured" };
  const email = input.email.trim().toLowerCase();
  if (!email || !input.businessName.trim()) {
    return { ok: false, error: "Email and business name are required" };
  }
  try {
    const users = await sql`
      select id from neon_auth."user" where lower(email) = ${email} limit 1
    `;
    const userId = (users[0] as { id: string } | undefined)?.id;
    if (!userId) {
      return {
        ok: false,
        error: `No MATNESS account for ${email}. Ask them to sign up at /account/signup first, then add them here.`,
      };
    }
    const existing = await sql`select id from public.dealers where id = ${userId} limit 1`;
    if (existing.length > 0) {
      return { ok: false, error: `${email} is already a dealer.` };
    }
    await sql`
      insert into public.dealers (
        id, business_name, contact_name, contact_phone, tier, status, notes
      ) values (
        ${userId}, ${input.businessName.trim()}, ${input.contactName?.trim() || null},
        ${input.contactPhone?.trim() || null}, ${input.tier ?? "authorized"},
        ${input.status ?? "pending"}, ${input.notes?.trim() || null}
      )
    `;
    return { ok: true, id: userId };
  } catch (e) {
    console.error("[dealers] createDealer failed", e);
    return { ok: false, error: "Could not create the dealer record." };
  }
}

/** Assign a tier. Resets the 6-month review clock, because assigning a tier IS
 *  the review. */
export async function setDealerTier(id: string, tier: DealerTier): Promise<boolean> {
  const sql = db();
  if (!sql) return false;
  try {
    await sql`
      update public.dealers set
        tier = ${tier},
        tier_assigned_at = now(),
        tier_review_due_at = now() + interval '6 months',
        updated_at = now()
      where id = ${id}
    `;
    return true;
  } catch {
    return false;
  }
}

export async function setDealerStatus(id: string, status: DealerStatus): Promise<boolean> {
  const sql = db();
  if (!sql) return false;
  try {
    await sql`
      update public.dealers set status = ${status}, updated_at = now() where id = ${id}
    `;
    return true;
  } catch {
    return false;
  }
}

/** Every dealer with their account email and sales totals, for /admin/dealers.
 *  Aggregates in SQL rather than N+1 getDealerSales() calls. */
export async function listDealersForAdmin(): Promise<DealerWithEmail[]> {
  const sql = db();
  if (!sql) return [];
  const windowStart = new Date(Date.now() - ROLLING_WINDOW_DAYS * 86400_000).toISOString();
  try {
    const rows = await sql`
      select
        d.*,
        u.email,
        coalesce(o.sets_180d, 0) as sets_180d,
        coalesce(o.lifetime_sets, 0) as lifetime_sets
      from public.dealers d
      left join neon_auth."user" u on u.id = d.id
      left join (
        select
          dealer_id,
          sum(set_count) filter (where created_at >= ${windowStart}) as sets_180d,
          sum(set_count) as lifetime_sets
        from public.orders
        where dealer_id is not null and status <> 'cancelled'
        group by dealer_id
      ) o on o.dealer_id = d.id
      order by d.created_at desc
    `;
    return (rows as DealerWithEmail[]).map((r) => ({
      ...r,
      sets_180d: Number(r.sets_180d ?? 0),
      lifetime_sets: Number(r.lifetime_sets ?? 0),
    }));
  } catch {
    return [];
  }
}

/** Orders attributed to one dealer, newest first — for their dashboard. */
export async function listOrdersForDealer(dealerId: string, limit = 50) {
  const sql = db();
  if (!sql || !dealerId) return [];
  try {
    const rows = await sql`
      select id, created_at, status, amount_total_cents, currency, set_count, items
      from public.orders
      where dealer_id = ${dealerId}
      order by created_at desc
      limit ${limit}
    `;
    return rows as Array<{
      id: string;
      created_at: string;
      status: string;
      amount_total_cents: number;
      currency: string;
      set_count: number;
      items: Array<{ description: string; quantity: number }>;
    }>;
  } catch {
    return [];
  }
}
