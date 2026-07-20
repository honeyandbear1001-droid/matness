import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, verifySessionValue } from "@/lib/adminAuth";
import { getCheckoutSession, paymentIntentId, setPaymentIntentMeta } from "@/lib/stripe";
import { orderConfirmationEmail, sendEmail } from "@/lib/email";
import { markConfirmationEmailSent } from "@/lib/orders";

export const runtime = "nodejs";

/* Re-send the purchase confirmation email for one order (e.g. the customer
 * lost it, or the order predates the email setup). */
export async function POST(req: Request) {
  const jar = await cookies();
  if (!verifySessionValue(jar.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.redirect(new URL("/admin/login", req.url), 303);
  }

  const form = await req.formData().catch(() => null);
  const sessionId = String(form?.get("session_id") ?? "");
  const back = (q: string) => NextResponse.redirect(new URL(`/admin?${q}`, req.url), 303);
  if (!sessionId) return back("error=missing-order");

  const session = await getCheckoutSession(sessionId);
  const email = session?.customer_details?.email;
  if (!session || !email) return back("error=no-customer-email");
  const ref = session.client_reference_id || session.id;

  const { subject, html } = orderConfirmationEmail(session);
  const sent = await sendEmail({ to: email, subject, html });
  if (!sent.ok) return back(`error=email-failed&ref=${encodeURIComponent(ref)}`);

  const pi = paymentIntentId(session);
  if (pi) await setPaymentIntentMeta(pi, { confirmation_email_at: new Date().toISOString() });
  await markConfirmationEmailSent(sessionId);
  return back(`confirmed=${encodeURIComponent(ref)}`);
}
