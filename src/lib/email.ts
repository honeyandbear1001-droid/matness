/* Transactional email — Resend REST API, no SDK.
 *
 * Safe no-op until RESEND_API_KEY is set (checkout + admin keep working, we
 * just log that the email was skipped). Templates are hand-built, table-based
 * HTML with inline styles so they render in Gmail/Outlook/Apple Mail, styled
 * to the v2 dark-luxe brand: dark header band, paper body, brass accents.
 */

import { site, whatsappLink } from "@/lib/site";
import { deliveryWindow } from "@/lib/pricing";
import type { StripeSession, StripeLineItem } from "@/lib/stripe";
import { shippingDetails } from "@/lib/stripe";

const FROM_FALLBACK = "MATNESS <onboarding@resend.dev>"; // works before the domain is verified

/* Absolute, non-redirecting logo URL for the masthead. Email clients block
 * data-URIs and often won't follow redirects on <img> — the apex matness.co
 * 308-redirects to www, so we point straight at the www asset (200 image/png).
 * Gold-on-transparent mark, so it reads on the dark header band. */
const LOGO_URL = "https://www.matness.co/logo.png";

export async function sendEmail(opts: {
  to: string | string[];
  subject: string;
  html: string;
}): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  const to = Array.isArray(opts.to) ? opts.to : [opts.to];
  if (!key) {
    console.log("[email] RESEND_API_KEY not set — skipped:", opts.subject, `(${to.length} recipient(s))`);
    return { ok: false, skipped: true };
  }
  const payload: Record<string, unknown> = {
    from: process.env.EMAIL_FROM || FROM_FALLBACK,
    to,
    subject: opts.subject,
    html: opts.html,
  };
  if (process.env.EMAIL_REPLY_TO) payload.reply_to = process.env.EMAIL_REPLY_TO;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.text().catch(() => "");
      // Resend's error text says e.g. "domain is not verified"; keep it short.
      console.error("[email] send failed", res.status, err.slice(0, 300), "| subject:", opts.subject);
      return { ok: false, error: `Resend ${res.status}` };
    }
    return { ok: true };
  } catch (e) {
    console.error("[email] send failed", e);
    return { ok: false, error: "network" };
  }
}

/* ---------------------------------------------------------------- palette */
const DARK = "#141009"; // brand near-black (header/footer bands, buttons)
const CREAM = "#EFE7D8"; // text on dark
const PAPER = "#F6F1E6"; // email body ground
const CARD = "#FFFDF8"; // receipt card
const INK = "#221A12"; // text on paper
const MUT = "#8A7B64"; // muted text on paper
const BRASS = "#A8874A"; // brass, darkened for contrast on paper
const HAIR = "#E4DAC6"; // hairline on paper

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif";

const SYMBOL: Record<string, string> = { myr: "RM", sgd: "S$", usd: "US$" };
function money(cents?: number, cur?: string): string {
  if (cents == null) return "";
  const sym = SYMBOL[(cur || "myr").toLowerCase()] || (cur || "").toUpperCase() + " ";
  return `${sym} ${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* --------------------------------------------------------------- building blocks */

function eyebrow(text: string): string {
  return `<p style="margin:0 0 14px;font-family:${SANS};font-size:11px;letter-spacing:3px;text-transform:uppercase;color:${BRASS};">${text}</p>`;
}

function heading(text: string): string {
  return `<h1 style="margin:0 0 14px;font-family:${SERIF};font-weight:400;font-size:30px;line-height:1.15;color:${INK};">${text}</h1>`;
}

function para(text: string): string {
  return `<p style="margin:0 0 22px;font-family:${SANS};font-size:15px;line-height:1.65;color:${INK};">${text}</p>`;
}

function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 8px;"><tr>
    <td style="border-radius:999px;background:${DARK};">
      <a href="${href}" style="display:inline-block;padding:14px 32px;font-family:${SANS};font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${CREAM};text-decoration:none;border-radius:999px;">${label}</a>
    </td></tr></table>`;
}

function itemsTable(items: StripeLineItem[], total?: number, currency?: string): string {
  const rows = items
    .map(
      (li) => `<tr>
      <td style="padding:14px 20px;border-top:1px solid ${HAIR};font-family:${SANS};font-size:14px;line-height:1.5;color:${INK};">
        ${esc(li.description || "Bespoke leather mats")}${li.quantity && li.quantity > 1 ? `<br><span style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${MUT};">Qty ${li.quantity}</span>` : ""}
      </td>
      <td align="right" style="padding:14px 20px;border-top:1px solid ${HAIR};font-family:${SERIF};font-size:15px;color:${INK};white-space:nowrap;">${money(li.amount_total, li.currency || currency)}</td>
    </tr>`
    )
    .join("");
  const totalRow =
    total != null
      ? `<tr>
      <td style="padding:16px 20px;border-top:1px solid ${HAIR};font-family:${SANS};font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:${MUT};">Total paid</td>
      <td align="right" style="padding:16px 20px;border-top:1px solid ${HAIR};font-family:${SERIF};font-size:20px;color:${BRASS};white-space:nowrap;">${money(total, currency)}</td>
    </tr>`
      : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;background:${CARD};border:1px solid ${HAIR};border-radius:14px;border-collapse:separate;overflow:hidden;">
    ${rows}${totalRow}
  </table>`;
}

function addressBlock(session: StripeSession): string {
  const ship = shippingDetails(session);
  const a = ship?.address;
  if (!a?.line1) return "";
  const lines = [ship?.name, a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(" "), [a.state, a.country].filter(Boolean).join(", ")]
    .filter(Boolean)
    .map((l) => esc(String(l)))
    .join("<br>");
  return `<p style="margin:0 0 6px;font-family:${SANS};font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:${MUT};">Shipping to</p>
    <p style="margin:0 0 26px;font-family:${SANS};font-size:14px;line-height:1.65;color:${INK};">${lines}</p>`;
}

/** Shared shell: dark MATNESS masthead, paper body, dark footer. */
function shell(preheader: string, content: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(site.name)}</title></head>
<body style="margin:0;padding:0;background:${PAPER};">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${esc(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${PAPER};">
    <tr><td align="center" style="padding:28px 16px 48px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;">

        <!-- masthead -->
        <tr><td style="background:${DARK};border-radius:16px 16px 0 0;padding:30px 40px;text-align:center;">
          <a href="${site.url}" style="text-decoration:none;">
            <img src="${LOGO_URL}" width="150" height="54" alt="${esc(site.name)}" style="display:inline-block;width:150px;height:54px;max-width:150px;border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;" />
          </a>
          <div style="margin:14px auto 0;width:44px;border-top:1px solid ${BRASS};font-size:0;line-height:0;">&nbsp;</div>
          <p style="margin:12px 0 0;font-family:${SANS};font-size:10px;letter-spacing:3.5px;text-transform:uppercase;color:#9F9079;">${esc(site.tagline)}</p>
        </td></tr>

        <!-- body -->
        <tr><td style="background:${PAPER};border:1px solid ${HAIR};border-top:0;padding:40px;">
          ${content}
        </td></tr>

        <!-- footer -->
        <tr><td style="background:${DARK};border-radius:0 0 16px 16px;padding:26px 40px;text-align:center;">
          <p style="margin:0 0 6px;font-family:${SANS};font-size:12px;line-height:1.7;color:#9F9079;">
            Questions about your order? <a href="${whatsappLink("Hi MATNESS! I have a question about my order.")}" style="color:${CREAM};text-decoration:underline;">Message us on WhatsApp</a>
          </p>
          <p style="margin:0;font-family:${SANS};font-size:11px;color:#6E6250;">${esc(site.name)} · ${esc(site.productLine)} · <a href="${site.url}" style="color:#6E6250;text-decoration:none;">${esc(site.domain)}</a></p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/* ------------------------------------------------------------ templates */

/** Purchase confirmation — sent by the Stripe webhook the moment payment lands. */
export function orderConfirmationEmail(session: StripeSession): { subject: string; html: string } {
  const ref = session.client_reference_id || session.id;
  const firstName = (session.customer_details?.name || "").trim().split(/\s+/)[0];
  const items = session.line_items?.data ?? [];
  const content = [
    eyebrow(`Order confirmed · ${esc(ref)}`),
    heading("Your build is underway."),
    para(
      `${firstName ? esc(firstName) + ", thank" : "Thank"} you — payment received. Each MATNESS set is hand-made to order, and yours is on the bench now. Estimated ready by <strong>${esc(deliveryWindow())}</strong>; we'll email you again the moment it ships.`
    ),
    itemsTable(items, session.amount_total, session.currency),
    addressBlock(session),
    button(whatsappLink(`Hi MATNESS! Question about my order ${ref}.`), "Questions? Message us"),
    `<p style="margin:14px 0 0;font-family:${SANS};font-size:13px;color:${MUT};">Keep this email — your order reference is <span style="color:${INK};">${esc(ref)}</span>.</p>`,
  ].join("");
  return {
    subject: `Order confirmed — your MATNESS build has begun (${ref})`,
    html: shell("Payment received. Your bespoke mats are being hand-made now.", content),
  };
}

/** Internal new-order alert — sent to the store (ORDER_NOTIFICATION_EMAIL) the
 *  moment a payment lands, so Jessie sees every sale and can manage it from the
 *  dashboard without ever opening Stripe. */
export function newOrderNotificationEmail(session: StripeSession): { subject: string; html: string } {
  const ref = session.client_reference_id || session.id;
  const items = session.line_items?.data ?? [];
  const c = session.customer_details;
  const total = money(session.amount_total, session.currency);
  const dash = `${site.url}/admin`;

  const rows: [string, string][] = [];
  if (c?.name) rows.push(["Customer", esc(c.name)]);
  if (c?.email) rows.push(["Email", `<a href="mailto:${esc(c.email)}" style="color:${BRASS};text-decoration:none;">${esc(c.email)}</a>`]);
  if (c?.phone) rows.push(["Phone", `<a href="tel:${esc(c.phone)}" style="color:${INK};text-decoration:none;">${esc(c.phone)}</a>`]);
  const contact = rows.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;background:${CARD};border:1px solid ${HAIR};border-radius:14px;border-collapse:separate;overflow:hidden;">${rows
        .map(
          ([k, v], i) => `<tr>
          <td style="padding:12px 20px;${i ? `border-top:1px solid ${HAIR};` : ""}font-family:${SANS};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${MUT};white-space:nowrap;vertical-align:top;">${k}</td>
          <td style="padding:12px 20px;${i ? `border-top:1px solid ${HAIR};` : ""}font-family:${SANS};font-size:14px;color:${INK};">${v}</td>
        </tr>`
        )
        .join("")}</table>`
    : "";

  // How-to card: plain-language steps so she knows exactly what the dashboard does.
  const howto = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;background:${CARD};border:1px solid ${HAIR};border-radius:14px;border-collapse:separate;overflow:hidden;"><tr><td style="padding:20px 22px;">
    <p style="margin:0 0 12px;font-family:${SANS};font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:${BRASS};">Manage this order</p>
    <p style="margin:0 0 8px;font-family:${SANS};font-size:14px;line-height:1.6;color:${INK};"><strong>1.</strong> Open the dashboard using the button below.</p>
    <p style="margin:0 0 8px;font-family:${SANS};font-size:14px;line-height:1.6;color:${INK};"><strong>2.</strong> Find order <strong>${esc(ref)}</strong> in the list.</p>
    <p style="margin:0 0 8px;font-family:${SANS};font-size:14px;line-height:1.6;color:${INK};"><strong>3.</strong> When it ships, add the courier &amp; tracking and press <strong>Mark shipped</strong> — the customer is emailed automatically.</p>
    <p style="margin:0;font-family:${SANS};font-size:14px;line-height:1.6;color:${INK};"><strong>4.</strong> Need to re-send the receipt? Use <strong>Re-send confirmation</strong> on the same row.</p>
  </td></tr></table>`;

  const content = [
    eyebrow(`New order · ${esc(ref)}`),
    heading(`New order — ${total}`),
    para(`A payment just cleared for a bespoke MATNESS set. Here's everything you need — manage the whole order from the dashboard.`),
    contact,
    itemsTable(items, session.amount_total, session.currency),
    addressBlock(session),
    howto,
    button(dash, "Open the dashboard"),
    `<p style="margin:14px 0 0;font-family:${SANS};font-size:12px;line-height:1.6;color:${MUT};">Dashboard link: <a href="${dash}" style="color:${MUT};">${esc(dash.replace(/^https?:\/\//, ""))}</a> · sign in with the store password.</p>`,
  ].join("");

  return {
    subject: `New MATNESS order — ${total} (${ref})`,
    html: shell(`New order ${ref} — ${total}. Manage it from the dashboard.`, content),
  };
}

/** Shipping notification — triggered by Jessie from /admin. */
export function shippingEmail(
  session: StripeSession,
  ship: { carrier?: string; tracking?: string; trackingUrl?: string }
): { subject: string; html: string } {
  const ref = session.client_reference_id || session.id;
  const firstName = (session.customer_details?.name || "").trim().split(/\s+/)[0];
  const items = session.line_items?.data ?? [];
  const trackBits: string[] = [];
  if (ship.carrier || ship.tracking) {
    trackBits.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;background:${CARD};border:1px solid ${HAIR};border-radius:14px;border-collapse:separate;overflow:hidden;"><tr>
      <td style="padding:18px 20px;">
        ${ship.carrier ? `<p style="margin:0 0 4px;font-family:${SANS};font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:${MUT};">${esc(ship.carrier)}</p>` : ""}
        ${ship.tracking ? `<p style="margin:0;font-family:${SANS};font-size:17px;letter-spacing:1px;color:${INK};">${esc(ship.tracking)}</p>` : ""}
      </td></tr></table>`);
  }
  if (ship.trackingUrl) trackBits.push(button(ship.trackingUrl, "Track your parcel"));
  const content = [
    eyebrow(`On its way · ${esc(ref)}`),
    heading("Your mats are on the way."),
    para(
      `${firstName ? esc(firstName) + ", good" : "Good"} news — your bespoke set has left our workshop and is with the courier now.${ship.tracking ? " Track it any time with the details below." : ""}`
    ),
    ...trackBits,
    itemsTable(items, undefined, session.currency),
    addressBlock(session),
    `<p style="margin:0;font-family:${SANS};font-size:13px;line-height:1.7;color:${MUT};">Fitting takes under a minute — each piece is cut for your exact cabin, so it drops straight in. If anything's not perfect, just reply or message us on WhatsApp.</p>`,
  ].join("");
  return {
    subject: `Your MATNESS order is on the way ✦ ${ref}`,
    html: shell("Your bespoke mats have shipped." + (ship.tracking ? ` Tracking: ${ship.tracking}` : ""), content),
  };
}
