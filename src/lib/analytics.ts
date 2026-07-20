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

/* The tag snippets load with next/script's afterInteractive strategy, which
 * runs them AFTER React hydration. An event fired from a mount effect — the
 * thank-you page's Purchase — therefore beats fbq/gtag into existence and is
 * dropped. Retry briefly instead of bailing on the first miss. */
function whenReady(ready: () => boolean, fire: () => void) {
  if (typeof window === "undefined") return;
  if (ready()) return fire();
  let tries = 0;
  const id = window.setInterval(() => {
    if (ready()) {
      window.clearInterval(id);
      fire();
    } else if (++tries >= 40) {
      window.clearInterval(id); // ~10s — the tag is blocked or absent
    }
  }, 250);
}

/** Send a Meta Pixel standard event once the pixel exists. */
function fbqTrack(event: string, params?: Record<string, unknown>) {
  if (!META_PIXEL_ID) return;
  whenReady(
    () => typeof window.fbq === "function",
    () => window.fbq!("track", event, params)
  );
}

/** Send a gtag event once the tag exists. */
function gtagEvent(event: string, params?: Record<string, unknown>) {
  if (!GOOGLE_ADS_ID && !GA4_ID) return;
  whenReady(
    () => typeof window.gtag === "function",
    () => window.gtag!("event", event, params)
  );
}

/** One configured build, in the shape both Meta and GA4 need. */
export type TrackedItem = {
  id: string;
  name: string;
  priceCents: number;
  qty?: number;
};

/** Meta wants prices in major units and its own `contents` shape. */
function metaContent(items: TrackedItem[], currency: string) {
  const qty = (i: TrackedItem) => i.qty ?? 1;
  return {
    content_type: "product",
    content_ids: items.map((i) => i.id),
    contents: items.map((i) => ({
      id: i.id,
      quantity: qty(i),
      item_price: i.priceCents / 100,
    })),
    num_items: items.reduce((n, i) => n + qty(i), 0),
    value: items.reduce((n, i) => n + (i.priceCents / 100) * qty(i), 0),
    currency: currency.toUpperCase(),
  };
}

/** GA4 ecommerce `items` array. */
function ga4Items(items: TrackedItem[]) {
  return items.map((i) => ({
    item_id: i.id,
    item_name: i.name,
    price: i.priceCents / 100,
    quantity: i.qty ?? 1,
  }));
}

function ga4Value(items: TrackedItem[]) {
  return items.reduce((n, i) => n + (i.priceCents / 100) * (i.qty ?? 1), 0);
}

/**
 * Fire ViewContent — the configured build was seen with a live price. Call once
 * per session when the configurator scrolls into view; Meta uses it to seed the
 * top of the funnel and to build retargeting audiences.
 */
export function trackViewContent(item: TrackedItem, currency: string) {
  if (typeof window === "undefined") return;

  fbqTrack("ViewContent", { ...metaContent([item], currency), content_name: item.name });

  gtagEvent("view_item", {
    currency: currency.toUpperCase(),
    value: ga4Value([item]),
    items: ga4Items([item]),
  });
}

/** Fire AddToCart. Call from the Add-to-cart handler, after the item lands. */
export function trackAddToCart(item: TrackedItem, currency: string) {
  if (typeof window === "undefined") return;

  fbqTrack("AddToCart", { ...metaContent([item], currency), content_name: item.name });

  gtagEvent("add_to_cart", {
    currency: currency.toUpperCase(),
    value: ga4Value([item]),
    items: ga4Items([item]),
  });
}

/**
 * Fire InitiateCheckout — call the instant a Buy/Checkout button is pressed,
 * BEFORE the redirect to Stripe. Firing after the fetch resolves risks the
 * navigation killing the pixel request.
 */
export function trackInitiateCheckout(items: TrackedItem[], currency: string) {
  if (typeof window === "undefined" || items.length === 0) return;

  fbqTrack("InitiateCheckout", metaContent(items, currency));

  gtagEvent("begin_checkout", {
    currency: currency.toUpperCase(),
    value: ga4Value(items),
    items: ga4Items(items),
  });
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
  fbqTrack("Contact", { cta_location: location });

  // Google Ads conversion
  if (GOOGLE_ADS_ID && GOOGLE_ADS_WHATSAPP_LABEL) {
    gtagEvent("conversion", {
      send_to: `${GOOGLE_ADS_ID}/${GOOGLE_ADS_WHATSAPP_LABEL}`,
    });
  }

  // GA4 custom event (also useful as a GA4-imported Ads conversion)
  gtagEvent("whatsapp_click", {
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
  fbqTrack("Purchase", {
    value,
    currency,
    content_type: "product",
  });

  // Google Ads purchase conversion (with value + currency so bidding can optimise ROAS)
  if (GOOGLE_ADS_ID && GOOGLE_ADS_PURCHASE_LABEL) {
    gtagEvent("conversion", {
      send_to: `${GOOGLE_ADS_ID}/${GOOGLE_ADS_PURCHASE_LABEL}`,
      value,
      currency,
      transaction_id: opts.transactionId || "",
    });
  }

  // GA4 standard ecommerce purchase event
  gtagEvent("purchase", {
    transaction_id: opts.transactionId || "",
    value,
    currency,
  });
}

/**
 * Fire the welcome-gift email-signup lead. Meta "Lead" + GA4 "generate_lead".
 * No PII in params. Safe to call even if analytics isn't configured.
 */
export function trackLead() {
  if (typeof window === "undefined") return;

  fbqTrack("Lead", { content_name: "welcome_gift_popup" });

  gtagEvent("generate_lead", { method: "welcome_gift_popup" });
}
