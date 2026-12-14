/* Thin Stripe REST helpers — shared by the webhook, /thank-you and /admin.
 * Same zero-dependency approach as /api/checkout: plain fetch, no SDK. */

const API = "https://api.stripe.com/v1";

function secretKey(): string | null {
  return process.env.STRIPE_SECRET_KEY || null;
}

export type StripeAddress = {
  line1?: string | null;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
};

export type StripeLineItem = {
  description?: string;
  quantity?: number;
  amount_total?: number;
  currency?: string;
};

export type StripePaymentIntent = {
  id: string;
  metadata?: Record<string, string>;
};

export type StripeShippingDetails = {
  name?: string | null;
  address?: StripeAddress | null;
};

export type StripeSession = {
  id: string;
  created?: number;
  payment_status?: string;
  status?: string;
  amount_total?: number;
  currency?: string;
  client_reference_id?: string | null;
  customer_details?: { email?: string | null; name?: string | null; phone?: string | null };
  // Older API versions put shipping on the session root; newer ones nest it.
  shipping_details?: StripeShippingDetails | null;
  collected_information?: { shipping_details?: StripeShippingDetails | null } | null;
  line_items?: { data?: StripeLineItem[] };
  payment_intent?: string | StripePaymentIntent | null;
  metadata?: Record<string, string>;
};

export function shippingDetails(s: StripeSession): StripeShippingDetails | null {
  return s.collected_information?.shipping_details ?? s.shipping_details ?? null;
}

export function paymentIntentId(s: StripeSession): string | null {
  const pi = s.payment_intent;
  if (!pi) return null;
  return typeof pi === "string" ? pi : pi.id;
}

export function paymentIntentMeta(s: StripeSession): Record<string, string> {
  const pi = s.payment_intent;
  if (pi && typeof pi === "object") return pi.metadata ?? {};
  return {};
}

export type StripeGetResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number | "no-key" | "network" };

/** Like stripeGet, but tells the caller WHY it failed (404 vs auth vs network),
 * so callers can decide between "give up" and "retry later". */
export async function stripeGetResult<T>(path: string): Promise<StripeGetResult<T>> {
  const sk = secretKey();
  if (!sk) {
    console.error("[stripe] STRIPE_SECRET_KEY not set — cannot call", path.split("?")[0]);
    return { ok: false, status: "no-key" };
  }
  try {
    const res = await fetch(`${API}${path}`, {
      headers: { Authorization: `Bearer ${sk}` },
      cache: "no-store",
    });
    if (!res.ok) {
      // Stripe error bodies carry a type/code but no customer data.
      const body = await res.text().catch(() => "");
      let code = "";
      try {
        const j = JSON.parse(body) as { error?: { type?: string; code?: string } };
        code = [j.error?.type, j.error?.code].filter(Boolean).join("/");
      } catch {
        /* ignore */
      }
      console.error("[stripe] GET failed", res.status, code, path.split("?")[0]);
      return { ok: false, status: res.status };
    }
    return { ok: true, data: (await res.json()) as T };
  } catch (e) {
    console.error("[stripe] GET network error", path.split("?")[0], e instanceof Error ? e.message : "");
    return { ok: false, status: "network" };
  }
}

export async function stripeGet<T>(path: string): Promise<T | null> {
  const r = await stripeGetResult<T>(path);
  return r.ok ? r.data : null;
}

export async function stripePost(path: string, params: Record<string, string>): Promise<boolean> {
  const sk = secretKey();
  if (!sk) return false;
  try {
    const body = new URLSearchParams(params);
    const res = await fetch(`${API}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${sk}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });
    if (!res.ok) console.error("[stripe] POST failed", res.status, path.split("?")[0]);
    return res.ok;
  } catch (e) {
    console.error("[stripe] POST network error", path.split("?")[0], e instanceof Error ? e.message : "");
    return false;
  }
}

/** One checkout session with line items + payment intent (for its metadata). */
export async function getCheckoutSession(id: string): Promise<StripeSession | null> {
  return stripeGet<StripeSession>(
    `/checkout/sessions/${encodeURIComponent(id)}?expand[]=line_items&expand[]=payment_intent`
  );
}

/** Same as getCheckoutSession but keeps the failure reason. */
export async function getCheckoutSessionResult(id: string): Promise<StripeGetResult<StripeSession>> {
  return stripeGetResult<StripeSession>(
    `/checkout/sessions/${encodeURIComponent(id)}?expand[]=line_items&expand[]=payment_intent`
  );
}

/** Recent completed checkout sessions, newest first (the /admin order list). */
export async function listCompletedSessions(limit = 100, createdSince?: number): Promise<StripeSession[]> {
  const since = createdSince ? `&created[gte]=${Math.floor(createdSince)}` : "";
  const res = await stripeGet<{ data?: StripeSession[] }>(
    `/checkout/sessions?limit=${limit}&status=complete${since}&expand[]=data.line_items&expand[]=data.payment_intent`
  );
  return res?.data ?? [];
}

/** Merge keys into a PaymentIntent's metadata (fulfilment state lives there). */
export async function setPaymentIntentMeta(
  piId: string,
  meta: Record<string, string>
): Promise<boolean> {
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(meta)) params[`metadata[${k}]`] = v;
  return stripePost(`/payment_intents/${encodeURIComponent(piId)}`, params);
}
