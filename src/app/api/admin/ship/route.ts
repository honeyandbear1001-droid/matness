import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, verifySessionValue } from "@/lib/adminAuth";
import { getCheckoutSession, paymentIntentId, setPaymentIntentMeta } from "@/lib/stripe";
import { sendEmail, shippingEmail } from "@/lib/email";

export const runtime = "nodejs";

/* Mark an order shipped: emails the customer a shipping notification and
 * stores the fulfilment state on the PaymentIntent's metadata (Stripe is the
 * order database — no extra storage). Called from a plain form on /admin. */
export async function POST(req: Request) {
  const jar = await cookies();
  if (!verifySessionValue(jar.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.redirect(new URL("/admin/login", req.url), 303);
  }

  const form = await req.formData().catch(() => null);
  const sessionId = String(form?.get("session_id") ?? "");
  const carrier = String(form?.get("carrier") ?? "").trim().slice(0, 60);
  const tracking = String(form?.get("tracking") ?? "").trim().slice(0, 80);
  const trackingUrlRaw = String(form?.get("tracking_url") ?? "").trim().slice(0, 300);
  const trackingUrl = /^https?:\/\//.test(trackingUrlRaw) ? trackingUrlRaw : "";

  const back = (q: string) => NextResponse.redirect(new URL(`/admin?${q}`, req.url), 303);
  if (!sessionId) return back("error=missing-order");

  const session = await getCheckoutSession(sessionId);
  if (!session) return back("error=order-not-found");
  const ref = session.client_reference_id || session.id;

  const email = session.customer_details?.email;
  if (email) {
    const { subject, html } = shippingEmail(session, { carrier, tracking, trackingUrl });
    const sent = await sendEmail({ to: email, subject, html });
    if (!sent.ok && !sent.skipped) return back(`error=email-failed&ref=${encodeURIComponent(ref)}`);
  }

  const pi = paymentIntentId(session);
  if (pi) {
    await setPaymentIntentMeta(pi, {
      shipped_at: new Date().toISOString(),
      ship_carrier: carrier,
      ship_tracking: tracking,
      ship_tracking_url: trackingUrl,
    });
  }

  return back(`shipped=${encodeURIComponent(ref)}${email ? "" : "&noemail=1"}`);
}
