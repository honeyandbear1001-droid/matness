import crypto from "crypto";
import { finaliseOrder } from "@/lib/fulfil";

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

  if (!secret) {
    console.error("[stripe] webhook received but STRIPE_WEBHOOK_SECRET is not set — ignored");
    return new Response("ok (webhook not configured)", { status: 200 });
  }

  const sig = req.headers.get("stripe-signature") || "";
  if (!verify(raw, sig, secret)) {
    console.error(
      "[stripe] webhook signature check failed —",
      sig ? "STRIPE_WEBHOOK_SECRET probably does not match this endpoint's signing secret" : "no Stripe-Signature header"
    );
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
    const sessionId = String(event.data?.object?.id ?? "");
    console.log("[stripe] webhook", event.type, event.id, sessionId);
    // finaliseOrder re-fetches the session and checks payment status itself;
    // an unpaid FPX "completed" event is logged and skipped there.
    const r = await finaliseOrder(sessionId, "webhook");
    if (r.transient) {
      // Something worth retrying failed (DB, Resend, Stripe hiccup) → Stripe retries.
      return new Response("temporary failure, retry", { status: 500 });
    }
  } else {
    console.log("[stripe] webhook ignored event type", event.type, event.id);
  }

  return new Response("ok", { status: 200 });
}

/* Verify the Stripe-Signature header (t=timestamp,v1=hmac) without the SDK. */
// Stripe may send several v1 signatures (e.g. while a secret is being rolled);
// accept the event if ANY of them matches.
function verify(payload: string, header: string, secret: string): boolean {
  let t = "";
  const v1s: string[] = [];
  for (const kv of header.split(",")) {
    const i = kv.indexOf("=");
    if (i < 0) continue;
    const k = kv.slice(0, i).trim();
    const v = kv.slice(i + 1).trim();
    if (k === "t") t = v;
    else if (k === "v1") v1s.push(v);
  }
  if (!t || v1s.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false; // 5-min replay window
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex"));
  return v1s.some((v1) => {
    const got = Buffer.from(v1);
    return got.length === expected.length && crypto.timingSafeEqual(expected, got);
  });
}
