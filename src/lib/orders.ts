// src/lib/orders.ts
/* Orders table — parameterized SQL against the Neon Postgres database via
 * @neondatabase/serverless. NEVER import this from client code (DATABASE_URL
 * is server-only). */

import { neon } from "@neondatabase/serverless";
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

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return neon(url);
}

export function ordersConfigured(): boolean {
  return !!process.env.DATABASE_URL;
}

/** Look up an existing account by email in neon_auth.user. Used to auto-link
 * a paid order to an account that already exists at checkout time. */
export async function findAuthUserIdByEmail(email: string): Promise<string | null> {
  const sql = db();
  if (!sql) return null;
  try {
    const rows = await sql`
      select id from neon_auth."user" where lower(email) = lower(${email}) limit 1
    `;
    return (rows[0] as { id: string } | undefined)?.id ?? null;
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
  const sql = db();
  if (!sql) {
    console.error("[orders] DATABASE_URL not set — order not recorded", session.id);
    return false;
  }
  const email = session.customer_details?.email;
  if (!email || !session.id) {
    console.error("[orders] session has no customer email — order not recorded", session.id);
    return false;
  }

  try {
    const existing = await sql`select id from public.orders where id = ${session.id} limit 1`;
    if (existing.length > 0) return true; // already recorded — idempotent no-op

    const customerId = await findAuthUserIdByEmail(email);
    const items: OrderItemSnapshot[] = (session.line_items?.data ?? []).map((li) => ({
      description: li.description || "Bespoke leather mats",
      quantity: li.quantity ?? 1,
      amount_total: li.amount_total ?? 0,
      currency: (li.currency || session.currency || "myr").toLowerCase(),
    }));

    await sql`
      insert into public.orders (
        id, customer_id, guest_email, customer_name, customer_phone, status,
        amount_total_cents, currency, items, shipping, promo_code,
        stripe_payment_intent_id
      ) values (
        ${session.id}, ${customerId}, ${email.toLowerCase()},
        ${session.customer_details?.name ?? null}, ${session.customer_details?.phone ?? null},
        'processing', ${session.amount_total ?? 0}, ${(session.currency || "myr").toLowerCase()},
        ${JSON.stringify(items)}::jsonb, ${JSON.stringify(shippingDetails(session))}::jsonb,
        ${promoCode}, ${paymentIntentId(session)}
      )
    `;
    return true;
  } catch (e) {
    console.error("[orders] upsertOrderFromSession failed", e);
    return false;
  }
}

/** Newest-first, for /admin. */
export async function listOrdersForAdmin(limit = 100): Promise<OrderRow[]> {
  const sql = db();
  if (!sql) return [];
  try {
    const rows = await sql`
      select * from public.orders order by created_at desc limit ${limit}
    `;
    return rows as OrderRow[];
  } catch {
    return [];
  }
}

export async function getOrderById(id: string): Promise<OrderRow | null> {
  const sql = db();
  if (!sql) return null;
  try {
    const rows = await sql`select * from public.orders where id = ${id} limit 1`;
    return (rows[0] as OrderRow | undefined) ?? null;
  } catch {
    return null;
  }
}

/** Scoped to one customer — the caller MUST have resolved customerId from a
 * verified session, never from client input. */
export async function listOrdersForCustomer(customerId: string): Promise<OrderRow[]> {
  const sql = db();
  if (!sql) return [];
  try {
    const rows = await sql`
      select * from public.orders where customer_id = ${customerId} order by created_at desc
    `;
    return rows as OrderRow[];
  } catch {
    return [];
  }
}

export async function markShipped(
  id: string,
  ship: { carrier: string; tracking: string; trackingUrl: string }
): Promise<boolean> {
  const sql = db();
  if (!sql) return false;
  try {
    await sql`
      update public.orders set
        status = 'shipped',
        shipped_at = now(),
        ship_carrier = ${ship.carrier},
        ship_tracking = ${ship.tracking},
        ship_tracking_url = ${ship.trackingUrl}
      where id = ${id}
    `;
    return true;
  } catch {
    return false;
  }
}

/** Atomically claim the right to send the confirmation email for an order row.
 * Returns "claimed" if this caller won, "taken" if someone already did, or
 * "unavailable" if there is no row / no database (caller falls back to the
 * Stripe PaymentIntent marker). Protects against the webhook and /thank-you
 * racing each other and emailing the buyer twice. */
export async function claimConfirmationEmail(id: string): Promise<"claimed" | "taken" | "unavailable"> {
  const sql = db();
  if (!sql) return "unavailable";
  try {
    const won = await sql`
      update public.orders set confirmation_email_at = now()
      where id = ${id} and confirmation_email_at is null
      returning id
    `;
    if (won.length > 0) return "claimed";
    const exists = await sql`select id from public.orders where id = ${id} limit 1`;
    return exists.length > 0 ? "taken" : "unavailable";
  } catch (e) {
    console.error("[orders] claimConfirmationEmail failed", id, e instanceof Error ? e.message : "");
    return "unavailable";
  }
}

/** Undo a claim after the send failed, so a retry can try again. */
export async function releaseConfirmationEmail(id: string): Promise<void> {
  const sql = db();
  if (!sql) return;
  try {
    await sql`update public.orders set confirmation_email_at = null where id = ${id}`;
  } catch (e) {
    console.error("[orders] releaseConfirmationEmail failed", id, e instanceof Error ? e.message : "");
  }
}

/** Which of these session ids already have an order row (for /admin). */
export async function existingOrderIds(ids: string[]): Promise<Set<string>> {
  const sql = db();
  if (!sql || ids.length === 0) return new Set();
  try {
    const rows = await sql`select id from public.orders where id = any(${ids})`;
    return new Set((rows as { id: string }[]).map((r) => r.id));
  } catch {
    return new Set();
  }
}

export async function markConfirmationEmailSent(id: string): Promise<void> {
  const sql = db();
  if (!sql) return;
  try {
    await sql`update public.orders set confirmation_email_at = now() where id = ${id}`;
  } catch {
    /* best-effort marker only — never block the email send over this */
  }
}

/** Guest -> account linking, the signup-time direction. Exact, case-insensitive
 * match: guest_email is stored lower-cased at write time, compared against
 * email.toLowerCase() — never a pattern/wildcard match (see Global
 * Constraints — this property was a real bug in an earlier implementation). */
export async function linkGuestOrdersToCustomer(email: string, customerId: string): Promise<void> {
  const sql = db();
  if (!sql) return;
  try {
    await sql`
      update public.orders set customer_id = ${customerId}
      where customer_id is null and guest_email = ${email.toLowerCase()}
    `;
  } catch {
    /* best-effort — worst case the buyer's older guest order stays unlinked */
  }
}
