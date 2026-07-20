import crypto from "crypto";
import { getCheckoutSession, paymentIntentId, paymentIntentMeta, setPaymentIntentMeta } from "@/lib/stripe";
import { orderConfirmationEmail, newOrderNotificationEmail, sendEmail } from "@/lib/email";
import { upsertOrderFromSession, markConfirmationEmailSent } from "@/lib/orders";

export const runtime = "nodejs";

/* Stripe webhook — the SERVER-TO-SERVER source of truth for fulfilment.
 * success_url alone is unreliable (buyer closes the tab) and spoofable; this is
 * what should actually trigger making the mats.
 *
 * Setup (client):
 *   1. Stripe Dashboard → Developers → Webhooks → add endpoint
 *        URL:    https://<your-domain>/api/stripe/webhook
 *        Events: checkout.session.completed, checkout.session.async_payment_succeeded
 *   2. Copy the signing secret (whsec_…) into STRIPE_WEBHOOK_SECRET.
 *
 * Until STRIPE_WEBHOOK_SECRET is set this endpoint is a no-op (acknowledges and
 * skips), so nothing breaks before it's wired.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const raw = await req.text(); // RAW body — required for signature verification

  if (!secret) return new Response("ok (webhook not configured)", { status: 200 });

  const sig = req.headers.get("stripe-signature") || "";
  if (!verify(raw, sig, secret)) {
    return new Response("invalid signature", { status: 400 });
  }

  let event: { id?: string; type?: string; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("bad payload", { status: 400 });
  }

  // checkout.session.completed (card/GrabPay) + async_payment_succeeded (FPX clears later)
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data?.object ?? {};
    const ref = (session.client_reference_id as string) || (session.id as string) || "";
    const paid = session.payment_status === "paid" || session.payment_status === "no_payment_required";
    if (paid && session.id) {
      console.log("[stripe] order paid", ref, session.metadata);
      // Re-fetch the session with line items + PI so the email shows the full
      // order, and so we can use PI metadata as an idempotency marker (Stripe
      // retries webhooks and fires two event types for async payments).
      const full = await getCheckoutSession(String(session.id));
      if (full) {
        const promoCode = full.metadata?.promo_code ?? null;
        await upsertOrderFromSession(full, promoCode);
      }
      const email = full?.customer_details?.email;
      const alreadySent = full ? !!paymentIntentMeta(full).confirmation_email_at : false;
      if (full && email && !alreadySent) {
        const { subject, html } = orderConfirmationEmail(full);
        const sent = await sendEmail({ to: email, subject, html });
        if (sent.ok) {
          // Internal new-order alert to the store. Best-effort: a failure here
          // must never block the customer receipt or trigger a webhook retry.
          const notify = (process.env.ORDER_NOTIFICATION_EMAIL || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          if (notify.length) {
            const n = newOrderNotificationEmail(full);
            await sendEmail({ to: notify, subject: n.subject, html: n.html });
          }
          const pi = paymentIntentId(full);
          if (pi) await setPaymentIntentMeta(pi, { confirmation_email_at: new Date().toISOString() });
          await markConfirmationEmailSent(String(session.id));
        } else if (!sent.skipped) {
          // Transient email failure → 500 so Stripe retries the webhook later.
          return new Response("email failed, retry", { status: 500 });
        }
      }
    }
  }

  return new Response("ok", { status: 200 });
}

/* Verify the Stripe-Signature header (t=timestamp,v1=hmac) without the SDK. */
function verify(payload: string, header: string, secret: string): boolean {
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
  const t = parts.t;
  const v1 = parts.v1;
  if (!t || !v1) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false; // 5-min replay window
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(v1));
  } catch {
    return false;
  }
}
