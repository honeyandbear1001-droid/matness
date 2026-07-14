/* ============================================================================
 *  Analytics & conversion tracking
 *  Every WhatsApp click is the conversion event for Google Ads. This module
 *  centralises firing that event to both Google Ads and GA4 (if configured).
 * ========================================================================== */

export const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || "";
export const GOOGLE_ADS_WHATSAPP_LABEL =
  process.env.NEXT_PUBLIC_GOOGLE_ADS_WHATSAPP_LABEL || "";
export const GOOGLE_ADS_PURCHASE_LABEL =
  process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL || "";
export const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID || "";
// Meta (Facebook/Instagram) Pixel — the ID from Events Manager, NOT the
// dataset's display name. fbq accepts pixel and dataset IDs interchangeably.
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";

export const analyticsEnabled = Boolean(GOOGLE_ADS_ID || GA4_ID || META_PIXEL_ID);

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

/**
 * Fire the WhatsApp-inquiry conversion. Call this the instant a CTA is
 * clicked, before navigation. Safe to call even if analytics isn't set up.
 *
 * @param location  Where on the page the click happened (hero, sticky, etc.)
 *                  so we can see which CTA converts best.
 */
export function trackWhatsAppClick(location: string) {
  if (typeof window === "undefined") return;

  // Meta Pixel — "Contact" is the standard event for a WhatsApp/chat inquiry,
  // usable directly as an ad-set optimisation goal.
  if (typeof window.fbq === "function") {
    window.fbq("track", "Contact", { cta_location: location });
  }

  if (typeof window.gtag !== "function") return;

  // Google Ads conversion
  if (GOOGLE_ADS_ID && GOOGLE_ADS_WHATSAPP_LABEL) {
    window.gtag("event", "conversion", {
      send_to: `${GOOGLE_ADS_ID}/${GOOGLE_ADS_WHATSAPP_LABEL}`,
    });
  }

  // GA4 custom event (also useful as a GA4-imported Ads conversion)
  window.gtag("event", "whatsapp_click", {
    event_category: "engagement",
    event_label: location,
    cta_location: location,
  });
}

/**
 * Fire the PURCHASE conversion — the real ROAS signal for smart bidding. Call
 * once on the verified-paid thank-you page. Amounts are in cents (Stripe's unit)
 * and converted to major units for gtag. Safe to call if analytics isn't set up.
 */
export function trackPurchase(opts: {
  valueCents?: number;
  currency?: string;
  transactionId?: string;
}) {
  if (typeof window === "undefined") return;

  const value = opts.valueCents != null ? opts.valueCents / 100 : undefined;
  const currency = (opts.currency || "myr").toUpperCase();

  // Meta Pixel standard Purchase event — value + currency feed ROAS optimisation
  if (typeof window.fbq === "function") {
    window.fbq("track", "Purchase", {
      value,
      currency,
      content_type: "product",
    });
  }

  if (typeof window.gtag !== "function") return;

  // Google Ads purchase conversion (with value + currency so bidding can optimise ROAS)
  if (GOOGLE_ADS_ID && GOOGLE_ADS_PURCHASE_LABEL) {
    window.gtag("event", "conversion", {
      send_to: `${GOOGLE_ADS_ID}/${GOOGLE_ADS_PURCHASE_LABEL}`,
      value,
      currency,
      transaction_id: opts.transactionId || "",
    });
  }

  // GA4 standard ecommerce purchase event
  window.gtag("event", "purchase", {
    transaction_id: opts.transactionId || "",
    value,
    currency,
  });
}
