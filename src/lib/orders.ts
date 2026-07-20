// src/lib/orders.ts
/* Orders table — plain REST against the NEW accounts/orders Supabase project's
 * PostgREST endpoint, using the service-role key (bypasses RLS by design — see
 * supabase/schema.sql, which defines no policies). Same zero-SDK approach as
 * src/lib/stripe.ts. NEVER import this with the anon key or from client code. */

import type { StripeSession } from "@/lib/stripe";
import { shippingDetails, paymentIntentId } from "@/lib/stripe";

export type OrderStatus = "processing" | "shipped" | "delivered" | "cancelled";

export type OrderItemSnapshot = {
  description: string;
  quantity: number;
  amount_total: number;
  currency: string;
};

export type OrderRow = {
  id: string;
  customer_id: string | null;
  guest_email: string;
  customer_name: string | null;
  customer_phone: string | null;
  status: OrderStatus;
  amount_total_cents: number;
  currency: string;
  items: OrderItemSnapshot[];
  shipping: unknown;
  promo_code: string | null;
  stripe_payment_intent_id: string | null;
  ship_carrier: string | null;
  ship_tracking: string | null;
  ship_tracking_url: string | null;
  created_at: string;
  shipped_at: string | null;
  confirmation_email_at: string | null;
};

function baseUrl(): string | null {
  return process.env.NEXT_PUBLIC_ACCOUNTS_SUPABASE_URL || null;
}

function serviceKey(): string | null {
  return process.env.ACCOUNTS_SUPABASE_SERVICE_ROLE_KEY || null;
}

export function ordersConfigured(): boolean {
  return !!(baseUrl() && serviceKey());
}

function restHeaders(extra?: Record<string, string>): Record<string, string> {
  const key = serviceKey()!;
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

/** Look up an existing account by email via the GoTrue admin API. Used to
 * auto-link a paid order to an account that already exists at checkout time. */
export async function findAuthUserIdByEmail(email: string): Promise<string | null> {
  if (!ordersConfigured()) return null;
  try {
    const res = await fetch(
      `${baseUrl()}/auth/v1/admin/users?email=${encodeURIComponent(email)}`,
      { headers: restHeaders(), cache: "no-store" }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { users?: { id: string; email?: string }[] };
    const match = (data.users ?? []).find(
      (u) => (u.email || "").toLowerCase() === email.toLowerCase()
    );
    return match?.id ?? null;
  } catch {
    return null;
  }
}

/** Insert-only, idempotent: if the order already exists (webhook retry), this
 * is a no-op and returns true WITHOUT touching the row — so a retry can never
 * clobber fulfilment fields (status/shipped_at/...) /admin may have written. */
export async function upsertOrderFromSession(
  session: StripeSession,
  promoCode: string | null
): Promise<boolean> {
  if (!ordersConfigured()) return false;
  const email = session.customer_details?.email;
  if (!email || !session.id) return false;

  try {
    const existing = await fetch(
      `${baseUrl()}/rest/v1/orders?id=eq.${encodeURIComponent(session.id)}&select=id`,
      { headers: restHeaders(), cache: "no-store" }
    );
    if (existing.ok) {
      const rows = (await existing.json()) as { id: string }[];
      if (rows.length > 0) return true; // already recorded — idempotent no-op
    }

    const customerId = await findAuthUserIdByEmail(email);
    const items: OrderItemSnapshot[] = (session.line_items?.data ?? []).map((li) => ({
      description: li.description || "Bespoke leather mats",
      quantity: li.quantity ?? 1,
      amount_total: li.amount_total ?? 0,
      currency: (li.currency || session.currency || "myr").toLowerCase(),
    }));

    const row = {
      id: session.id,
      customer_id: customerId,
      guest_email: email.toLowerCase(),
      customer_name: session.customer_details?.name ?? null,
      customer_phone: session.customer_details?.phone ?? null,
      status: "processing" as const,
      amount_total_cents: session.amount_total ?? 0,
      currency: (session.currency || "myr").toLowerCase(),
      items,
      shipping: shippingDetails(session),
      promo_code: promoCode,
      stripe_payment_intent_id: paymentIntentId(session),
    };

    const res = await fetch(`${baseUrl()}/rest/v1/orders`, {
      method: "POST",
      headers: restHeaders(),
      body: JSON.stringify([row]),
    });
    return res.ok;
  } catch (e) {
    console.error("[orders] upsertOrderFromSession failed", e);
    return false;
  }
}

/** Newest-first, for /admin. */
export async function listOrdersForAdmin(limit = 100): Promise<OrderRow[]> {
  if (!ordersConfigured()) return [];
  try {
    const res = await fetch(
      `${baseUrl()}/rest/v1/orders?select=*&order=created_at.desc&limit=${limit}`,
      { headers: restHeaders(), cache: "no-store" }
    );
    if (!res.ok) return [];
    return (await res.json()) as OrderRow[];
  } catch {
    return [];
  }
}

export async function getOrderById(id: string): Promise<OrderRow | null> {
  if (!ordersConfigured()) return null;
  try {
    const res = await fetch(
      `${baseUrl()}/rest/v1/orders?id=eq.${encodeURIComponent(id)}&select=*`,
      { headers: restHeaders(), cache: "no-store" }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as OrderRow[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

/** Scoped to one customer — the caller MUST have resolved customerId from a
 * verified session, never from client input. */
export async function listOrdersForCustomer(customerId: string): Promise<OrderRow[]> {
  if (!ordersConfigured()) return [];
  try {
    const res = await fetch(
      `${baseUrl()}/rest/v1/orders?customer_id=eq.${encodeURIComponent(customerId)}&select=*&order=created_at.desc`,
      { headers: restHeaders(), cache: "no-store" }
    );
    if (!res.ok) return [];
    return (await res.json()) as OrderRow[];
  } catch {
    return [];
  }
}

export async function markShipped(
  id: string,
  ship: { carrier: string; tracking: string; trackingUrl: string }
): Promise<boolean> {
  if (!ordersConfigured()) return false;
  try {
    const res = await fetch(`${baseUrl()}/rest/v1/orders?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: restHeaders(),
      body: JSON.stringify({
        status: "shipped",
        shipped_at: new Date().toISOString(),
        ship_carrier: ship.carrier,
        ship_tracking: ship.tracking,
        ship_tracking_url: ship.trackingUrl,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function markConfirmationEmailSent(id: string): Promise<void> {
  if (!ordersConfigured()) return;
  try {
    await fetch(`${baseUrl()}/rest/v1/orders?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: restHeaders(),
      body: JSON.stringify({ confirmation_email_at: new Date().toISOString() }),
    });
  } catch {
    /* best-effort marker only — never block the email send over this */
  }
}

/** Guest -> account linking, the signup-time direction. Exact, case-insensitive
 * match: `guest_email` is stored lower-cased at write time (see
 * upsertOrderFromSession), so comparing against `email.toLowerCase()` via
 * PostgREST `eq.` is a true exact match — not a pattern match. (Previously
 * this used `ilike.` on a raw, non-escaped value, which is a live SQL ILIKE
 * pattern: `_` matches any single character, so an email like
 * `jane_doe@example.com` could wrongly match a different guest's order,
 * e.g. `janeXdoe@example.com`, and link their order into this account.) */
export async function linkGuestOrdersToCustomer(email: string, customerId: string): Promise<void> {
  if (!ordersConfigured()) return;
  try {
    await fetch(
      `${baseUrl()}/rest/v1/orders?customer_id=is.null&guest_email=eq.${encodeURIComponent(email.toLowerCase())}`,
      {
        method: "PATCH",
        headers: restHeaders(),
        body: JSON.stringify({ customer_id: customerId }),
      }
    );
  } catch {
    /* best-effort — worst case the buyer's older guest order stays unlinked */
  }
}
