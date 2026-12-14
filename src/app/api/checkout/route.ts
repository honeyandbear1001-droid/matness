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
import { INSTALL_FEE, locationsFor } from "@/lib/install";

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
    install?: { type?: string; locationId?: string };
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const currency: CurrencyCode = body.currency ?? "MYR";
  if (!["MYR", "SGD", "USD"].includes(String(currency))) {
    return NextResponse.json({ error: "Unsupported currency" }, { status: 400 });
  }
  const items = (body.items ?? []).filter((i) => i && i.material && i.coverage);
  if (items.length === 0) {
    return NextResponse.json({ error: "Empty order" }, { status: 400 });
  }

  // Authoritative server-side pricing — recompute, never trust the client.
  const tiers = await fetchTiers();
  const priced = items.map((it) => {
    const { total, frontRear } = priceForSelection(
      tiers,
      { material: it.material, carType: it.carType, layer: it.layer, coverage: it.coverage },
      currency
    );
    const q = Number(it.qty ?? 1);
    const qty = Number.isInteger(q) && q >= 1 && q <= 50 ? q : 0;
    // Every option must be one the shop actually sells. Without this, an
    // unknown material with coverage "all" was priced as the boot mat alone.
    // (Boot-only items are priced from the boot tier alone, so only the mat
    // options that affect the price are checked for them.)
    const known =
      ["front_rear", "boot", "all"].includes(String(it.coverage)) &&
      (it.layer == null || ["dual", "single"].includes(String(it.layer))) &&
      (it.coverage === "boot" ||
        (["nappa", "luxe"].includes(String(it.material)) &&
          ["sedan", "suv", "mpv"].includes(String(it.carType)) &&
          frontRear > 0));
    return { ...it, qty, unitAmount: known ? total : 0 };
  });
  // Reject anything the price table can't price (unknown material/car type/
  // layer/coverage would otherwise come out as RM0) or a silly quantity.
  if (priced.some((i) => !(i.unitAmount > 0) || i.qty === 0 || !["front_rear", "boot", "all"].includes(String(i.coverage)))) {
    return NextResponse.json({ error: "Invalid item in order" }, { status: 400 });
  }
  // Shop installation: fee + location resolved server-side from the allowlist.
  let installLoc: ReturnType<typeof locationsFor>[number] | undefined;
  if (body.install?.type === "shop") {
    installLoc = locationsFor(currency).find((l) => l.id === body.install?.locationId);
    if (!installLoc) {
      return NextResponse.json({ error: "Invalid installation location" }, { status: 400 });
    }
  }
  const installFee = installLoc ? INSTALL_FEE[currency] ?? 0 : 0;
  const totalCents = priced.reduce((n, i) => n + i.unitAmount * i.qty, 0) + installFee;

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
    const promoId = process.env.STRIPE_PROMO_CODE_ID;
    if (promoId && body.promo === PROMO_CODE) {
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
        : `${grade} Leather Mats`;
      const cov = COVERAGE_LABEL[it.coverage]; // server label, never the client's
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

    if (installLoc) {
      const p = `line_items[${priced.length}]`;
      params.set(`${p}[quantity]`, "1");
      params.set(`${p}[price_data][currency]`, currency.toLowerCase());
      params.set(`${p}[price_data][unit_amount]`, String(installFee));
      params.set(`${p}[price_data][product_data][name]`, `Shop installation — ${installLoc.name}`);
      params.set(`${p}[price_data][product_data][description]`, `${installLoc.address} · We'll WhatsApp you to book an appointment`);
      params.set(`${p}[price_data][product_data][metadata][kind]`, "installation");
    }
    params.set("metadata[install]", installLoc ? "shop" : "self");
    if (installLoc) params.set("metadata[install_location]", `${installLoc.name} | ${installLoc.address}`.slice(0, 480));

    // Session-level metadata for fulfilment (kept compact — Stripe caps values at 500 chars).
    params.set("metadata[order_ref]", orderRef);
    params.set("metadata[currency]", currency);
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
    `Hi MATNESS! I'd like to order:\n${lines}\n` +
    (installLoc
      ? `Installation: shop install at ${installLoc.name}, ${installLoc.address} (${formatPrice(installFee, currency)})\n`
      : `Installation: I'll install myself\n`) +
    `\nTotal: ${formatPrice(totalCents, currency)} (${currency})\n` +
    `Please confirm fitment and send me the payment details.`;
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  return NextResponse.json({ whatsappUrl, mode: "whatsapp", orderRef });
}
