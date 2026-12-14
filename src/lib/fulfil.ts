/* finaliseOrder — the ONE place a paid Stripe Checkout session becomes a
 * recorded order + emails. Called from:
 *   - the Stripe webhook (normal path),
 *   - the /thank-you page (backup if the webhook is missing or failing),
 *   - the admin "sync recent paid orders" action (recovery).
 *
 * Safety:
 *   - Always re-fetches the session from Stripe with our secret key; nothing
 *     from the caller (event body, URL) is trusted except the session id.
 *   - Does nothing unless Stripe says payment_status is paid (or
 *     no_payment_required, i.e. a 100% discount).
 *   - Emails only ever go to the address on that Stripe session and to the
 *     shop's ORDER_NOTIFICATION_EMAIL — never to an address the caller chose.
 *   - Each email is sent at most once, tracked on the Stripe PaymentIntent's
 *     metadata (confirmation_email_at / store_notified_at). The customer email
 *     also takes an atomic claim on the order row so two callers racing (the
 *     webhook and /thank-you arrive within the same second) don't both send.
 *
 * Logging: only the order reference / session id, never names or emails.
 */

import {
  getCheckoutSessionResult,
  paymentIntentId,
  paymentIntentMeta,
  setPaymentIntentMeta,
  type StripeSession,
} from "@/lib/stripe";
import { orderConfirmationEmail, newOrderNotificationEmail, sendEmail } from "@/lib/email";
import {
  upsertOrderFromSession,
  ordersConfigured,
  claimConfirmationEmail,
  releaseConfirmationEmail,
} from "@/lib/orders";

export type FinaliseSource = "webhook" | "thank-you" | "admin-sync";

export type FinaliseResult = {
  sessionId: string;
  ref: string;
  /** true when something failed that is worth retrying later (webhook → 500). */
  transient: boolean;
  paid: boolean;
  recorded: "yes" | "failed" | "skipped";
  customerEmail: "sent" | "already-sent" | "failed" | "skipped";
  storeEmail: "sent" | "already-sent" | "failed" | "skipped";
  notes: string[];
};

function isPaid(s: StripeSession): boolean {
  return s.payment_status === "paid" || s.payment_status === "no_payment_required";
}

function storeRecipients(): string[] {
  return (process.env.ORDER_NOTIFICATION_EMAIL || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/* The webhook and the buyer's redirect to /thank-you usually land within a
 * second of each other. The one that lost the customer-email claim gives the
 * winner a few seconds to send the shop alert and mark it on Stripe, so the
 * shop does not get the same alert twice. If no marker appears, it sends. */
async function storeAlertSentElsewhere(sessionId: string): Promise<boolean> {
  for (let i = 0; i < 3; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const again = await getCheckoutSessionResult(sessionId);
    if (again.ok && paymentIntentMeta(again.data).store_notified_at) return true;
  }
  return false;
}

export async function finaliseOrder(sessionId: string, source: FinaliseSource): Promise<FinaliseResult> {
  const result: FinaliseResult = {
    sessionId,
    ref: sessionId,
    transient: false,
    paid: false,
    recorded: "skipped",
    customerEmail: "skipped",
    storeEmail: "skipped",
    notes: [],
  };
  const log = (msg: string) => {
    result.notes.push(msg);
    console.log(`[order] ${source} ${result.ref} (${sessionId}): ${msg}`);
  };

  if (!/^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId)) {
    log("not a Checkout session id — ignored");
    return result;
  }

  // 1. Re-fetch from Stripe. This is the only source of truth.
  const fetched = await getCheckoutSessionResult(sessionId);
  if (!fetched.ok) {
    // 404 = the session doesn't exist in THIS Stripe account/mode (wrong key,
    // or a forged id). Anything else (401, 429, 5xx, network) may recover.
    const permanent = fetched.status === 404 || fetched.status === 400;
    result.transient = !permanent;
    log(
      `could not read session from Stripe (${fetched.status})` +
        (fetched.status === 401 || fetched.status === 404
          ? " — check STRIPE_SECRET_KEY is the live key of the same Stripe account that took the payment"
          : "")
    );
    return result;
  }
  const session = fetched.data;
  result.ref = session.client_reference_id || session.id;

  // 2. Must be paid according to Stripe.
  if (!isPaid(session)) {
    log(`not paid yet (payment_status=${session.payment_status ?? "unknown"}) — nothing recorded or sent`);
    return result;
  }
  result.paid = true;

  // 3. Record the order row (idempotent insert).
  if (!ordersConfigured()) {
    log("DATABASE_URL not set — order row skipped");
  } else {
    const ok = await upsertOrderFromSession(session, session.metadata?.promo_code ?? null);
    result.recorded = ok ? "yes" : "failed";
    if (ok) log("order row recorded (or already present)");
    else {
      log("order row FAILED to save — will retry");
      result.transient = true;
    }
  }

  const meta = paymentIntentMeta(session);
  const pi = paymentIntentId(session);

  // Set when another request (webhook vs thank-you page) is handling this same
  // order right now; that request also sends the shop alert, so we wait for it.
  let raced = false;

  // 4. Customer confirmation — at most once.
  const customer = session.customer_details?.email;
  if (!customer) {
    log("customer email skipped: Stripe session has no customer email");
  } else if (meta.confirmation_email_at) {
    result.customerEmail = "already-sent";
    log("customer email already sent earlier (Stripe marker)");
  } else {
    const claim = await claimConfirmationEmail(session.id);
    if (claim === "taken") {
      raced = true;
      result.customerEmail = "already-sent";
      log("customer email already sent or being sent (order-row marker)");
    } else if (!pi && claim === "unavailable") {
      // No PaymentIntent (100% discount) and no order row: no safe marker, so
      // don't risk sending repeatedly. The admin can re-send manually.
      log("customer email skipped: no PaymentIntent and no order row to mark it sent — use Re-send in /admin");
    } else {
      const { subject, html } = orderConfirmationEmail(session);
      const sent = await sendEmail({ to: customer, subject, html });
      if (sent.ok) {
        result.customerEmail = "sent";
        log("customer email sent");
        if (pi) {
          const marked = await setPaymentIntentMeta(pi, { confirmation_email_at: new Date().toISOString() });
          if (!marked) log("WARNING: could not save the 'customer email sent' marker on Stripe");
        }
      } else {
        if (claim === "claimed") await releaseConfirmationEmail(session.id);
        if (sent.skipped) {
          log("customer email skipped: RESEND_API_KEY not set");
        } else {
          result.customerEmail = "failed";
          result.transient = true;
          log(`customer email FAILED (${sent.error ?? "unknown"}) — check the sending domain is verified in Resend`);
        }
      }
    }
  }

  // 5. Shop new-order alert — independent of the customer email, at most once.
  const shop = storeRecipients();
  if (!shop.length) {
    log("shop alert skipped: ORDER_NOTIFICATION_EMAIL not set");
  } else if (meta.store_notified_at) {
    result.storeEmail = "already-sent";
    log("shop alert already sent earlier (Stripe marker)");
  } else if (!pi) {
    // No marker possible; only send alongside a first-time customer email.
    if (result.customerEmail === "sent") {
      const n = newOrderNotificationEmail(session);
      const sent = await sendEmail({ to: shop, subject: n.subject, html: n.html });
      result.storeEmail = sent.ok ? "sent" : "failed";
      log(sent.ok ? "shop alert sent" : `shop alert FAILED (${sent.error ?? "skipped"})`);
    } else {
      log("shop alert skipped: no PaymentIntent to mark it sent");
    }
  } else if (raced && (await storeAlertSentElsewhere(sessionId))) {
    result.storeEmail = "already-sent";
    log("shop alert already sent by the other request handling this order");
  } else {
    const n = newOrderNotificationEmail(session);
    const sent = await sendEmail({ to: shop, subject: n.subject, html: n.html });
    if (sent.ok) {
      result.storeEmail = "sent";
      log("shop alert sent");
      const marked = await setPaymentIntentMeta(pi, { store_notified_at: new Date().toISOString() });
      if (!marked) log("WARNING: could not save the 'shop alert sent' marker on Stripe");
    } else if (sent.skipped) {
      log("shop alert skipped: RESEND_API_KEY not set");
    } else {
      result.storeEmail = "failed";
      result.transient = true;
      log(`shop alert FAILED (${sent.error ?? "unknown"}) — will retry`);
    }
  }

  return result;
}
