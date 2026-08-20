import { NextResponse } from "next/server";
import {
  fetchTiers,
  priceForSelection,
  formatPrice,
  type CurrencyCode,
  type Material,
  type CarType,
  type Layer,
  type Coverage,
} from "@/lib/pricing";
import { WHATSAPP_NUMBER } from "@/lib/site";
import { PROMO_CODE } from "@/lib/promo";
import { auth } from "@/lib/auth/server";
import {
  applyDiscount,
  discountBpsForTier,
  getActiveDealerForUser,
  setCountForItems,
} from "@/lib/dealers";

export const runtime = "nodejs";

type IncomingItem = {
  material: Material;
  carType: CarType;
  layer: Layer | null;
  coverage: Coverage;
  vehicle: string;
  name: string;
  qty?: number;
  // optional richer build spec — used for the Stripe line item + fulfilment
  colour?: string;
  colourCode?: string;
  coverageLabel?: string;
  image?: string;
};

const COVERAGE_LABEL: Record<Coverage, string> = {
  front_rear: "Front + Rear",
  boot: "Boot Only",
  all: "Full cabin + boot",
};

// Markets we ship to (Stripe needs an explicit allowlist). Broad on purpose —
// the brand sells internationally, not just MY/SG. Refine in the Dashboard later.
const SHIP_COUNTRIES = [
  "MY", "SG", "BN", "ID", "TH", "PH", "VN", "HK", "TW", "JP", "KR",
  "AU", "NZ", "AE", "SA", "QA", "KW", "GB", "IE", "US", "CA",
  "DE", "FR", "NL", "BE", "CH", "SE", "IT", "ES",
];

/** Absolute, https URL for a public asset path (Stripe needs absolute image URLs). */
function absUrl(origin: string, path?: string): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  if (path.startsWith("/")) return `${origin}${path}`;
  return null;
}

export async function POST(req: Request) {
  let body: {
    items?: IncomingItem[];
    currency?: CurrencyCode;
    idempotencyKey?: string;
    promo?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const currency: CurrencyCode = body.currency ?? "MYR";
  const items = (body.items ?? []).filter((i) => i && i.material && i.coverage);
  if (items.length === 0) {
    return NextResponse.json({ error: "Empty order" }, { status: 400 });
  }

  // Dealer pricing. The dealer is resolved from the VERIFIED session cookie and
  // never from the request body — a retail buyer cannot obtain dealer pricing by
  // posting a dealer_id, exactly as they cannot inject a bigger promo discount
  // (see the promotion-code note below). Only an ACTIVE dealer gets a discount;
  // pending and suspended partners pay list price.
  let dealer: { id: string; tier: string } | null = null;
  let discountBps = 0;
  try {
    const { data: session } = await auth.getSession();
    const userId = session?.user?.id;
    if (userId) {
      const d = await getActiveDealerForUser(userId);
      if (d) {
        dealer = { id: d.id, tier: d.tier };
        discountBps = await discountBpsForTier(d.tier);
      }
    }
  } catch {
    // No session, or auth/db unavailable → list price. Failing closed here means
    // a dealer occasionally sees a price that is too high (and tells us), rather
    // than the business silently giving away margin.
  }

  // Authoritative server-side pricing — recompute, never trust the client.
  const tiers = await fetchTiers();
  const priced = items.map((it) => {
    const { total } = priceForSelection(
      tiers,
      { material: it.material, carType: it.carType, layer: it.layer, coverage: it.coverage },
      currency
    );
    return {
      ...it,
      qty: Math.max(1, it.qty ?? 1),
      unitAmount: applyDiscount(total, discountBps),
    };
  });
  const totalCents = priced.reduce((n, i) => n + i.unitAmount * i.qty, 0);
  const setCount = setCountForItems(priced);

  const origin =
    req.headers.get("origin") ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    new URL(req.url).origin;

  // A human-readable order ref that ties the Stripe row to a workshop ticket.
  const orderRef = `MAT-${Date.now().toString(36).toUpperCase()}-${Math.floor(
    Math.random() * 1e4
  )
    .toString()
    .padStart(4, "0")}`;

  // --- Real checkout via Stripe (when keys are configured) ---
  const sk = process.env.STRIPE_SECRET_KEY;
  if (sk) {
    const params = new URLSearchParams();
    params.set("mode", "payment");
    // session_id lets /thank-you VERIFY the payment server-side (never trust ?status=paid).
    params.set("success_url", `${origin}/thank-you?session_id={CHECKOUT_SESSION_ID}`);
    params.set("cancel_url", `${origin}/?checkout=cancelled#configurator`);
    params.set("client_reference_id", orderRef);
    params.set("customer_creation", "always"); // buyer gets a Stripe receipt
    params.set("locale", "auto");
    params.set("phone_number_collection[enabled]", "true"); // MY/SG fulfilment + WhatsApp follow-up
    // Physical goods ship internationally — collect a delivery address.
    SHIP_COUNTRIES.forEach((c, i) => params.set(`shipping_address_collection[allowed_countries][${i}]`, c));
    // Auto-clean abandoned sessions (Stripe min is 30 min).
    params.set("expires_at", String(Math.floor(Date.now() / 1000) + 60 * 31));

    // Welcome-gift promo. The client sends only the code NAME; the real Stripe
    // promotion-code id lives server-side, so a tampered request can't inject a
    // bigger discount. Stripe forbids `discounts` + `allow_promotion_codes`
    // together, so these are mutually exclusive.
    // Dealer orders are already priced at partnership terms, so retail promo
    // codes do not stack on top of them.
    const promoId = dealer ? null : process.env.STRIPE_PROMO_CODE_ID;
    if (dealer) {
      // no discounts and no promo-code field at all for dealer checkouts
    } else if (promoId && body.promo === PROMO_CODE) {
      params.set("discounts[0][promotion_code]", promoId); // auto-apply, no typing
    } else {
      params.set("allow_promotion_codes", "true"); // buyer can type MATNESS100
    }
    if (promoId && body.promo === PROMO_CODE) {
      params.set("metadata[promo_code]", PROMO_CODE);
    }

    // Payment methods are left to the Dashboard: omitting payment_method_types
    // makes Stripe auto-offer every method that's *activated* and eligible for
    // the session's currency (card + local rails like FPX/GrabPay for MYR,
    // PayNow for SGD). Hardcoding a method that isn't yet activated 502s the
    // whole checkout — so we let Stripe decide. Activate the local rails in
    // Dashboard → Settings → Payments and they appear automatically.

    priced.forEach((it, idx) => {
      const p = `line_items[${idx}]`;
      const grade = it.material === "nappa" ? "Nappa" : "Luxe";
      const name = it.colour
        ? `${grade} Leather Mats — ${it.colour}`
        : it.name || `${grade} Leather Mats`;
      const cov = it.coverageLabel || COVERAGE_LABEL[it.coverage];
      const desc = `${it.vehicle} · ${cov} · Hand-made to order, 5–7 days`;
      params.set(`${p}[quantity]`, String(it.qty));
      params.set(`${p}[price_data][currency]`, currency.toLowerCase());
      params.set(`${p}[price_data][unit_amount]`, String(it.unitAmount));
      params.set(`${p}[price_data][product_data][name]`, name);
      params.set(`${p}[price_data][product_data][description]`, desc);
      const img = absUrl(origin, it.image);
      if (img) params.set(`${p}[price_data][product_data][images][0]`, img);
      // discrete fields the workshop / webhook can act on
      params.set(`${p}[price_data][product_data][metadata][colour]`, it.colour || "");
      params.set(`${p}[price_data][product_data][metadata][code]`, it.colourCode || "");
      params.set(`${p}[price_data][product_data][metadata][material]`, it.material);
      params.set(`${p}[price_data][product_data][metadata][car_type]`, it.carType);
      params.set(`${p}[price_data][product_data][metadata][layer]`, it.layer || "");
      params.set(`${p}[price_data][product_data][metadata][coverage]`, it.coverage);
    });

    // Session-level metadata for fulfilment (kept compact — Stripe caps values at 500 chars).
    params.set("metadata[order_ref]", orderRef);
    params.set("metadata[currency]", currency);
    // Dealer attribution + tier progress, carried to the webhook. set_count is
    // stamped for EVERY order (retail included) so the definition of a "set"
    // stays in one place; it only means anything when dealer_id is present.
    params.set("metadata[set_count]", String(setCount));
    if (dealer) {
      params.set("metadata[dealer_id]", dealer.id);
      params.set("metadata[dealer_tier]", dealer.tier);
      params.set("metadata[dealer_discount_bps]", String(discountBps));
    }
    priced.slice(0, 8).forEach((it, idx) => {
      const grade = it.material === "nappa" ? "Nappa" : "Luxe";
      params.set(
        `metadata[item_${idx}]`,
        `${grade} ${it.colour || ""} ${COVERAGE_LABEL[it.coverage]} ×${it.qty} | ${it.vehicle}`.slice(0, 480)
      );
    });

    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sk}`,
        "Content-Type": "application/x-www-form-urlencoded",
      };
      // Idempotency: a double-tap on mobile returns the SAME session for 24h.
      if (body.idempotencyKey) headers["Idempotency-Key"] = body.idempotencyKey;
      const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers,
        body: params.toString(),
      });
      const session = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: session?.error?.message || "Stripe error", orderRef },
          { status: 502 }
        );
      }
      return NextResponse.json({ url: session.url, mode: "stripe", orderRef });
    } catch {
      return NextResponse.json({ error: "Checkout unavailable" }, { status: 502 });
    }
  }

  // --- Fallback: pre-filled WhatsApp order (until Stripe keys are added) ---
  const lines = priced
    .map(
      (it) =>
        `• ${it.colour ? `${it.material === "nappa" ? "Nappa" : "Luxe"} ${it.colour}` : it.name} — ${it.vehicle}${
          it.qty > 1 ? ` ×${it.qty}` : ""
        } (${formatPrice(it.unitAmount * it.qty, currency)})`
    )
    .join("\n");
  const message =
    `Hi MATNESS! I'd like to order:\n${lines}\n\n` +
    `Total: ${formatPrice(totalCents, currency)} (${currency})\n` +
    `Please confirm fitment and send me the payment details.`;
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  return NextResponse.json({ whatsappUrl, mode: "whatsapp", orderRef });
}
