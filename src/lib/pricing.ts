/* ============================================================================
 *  MATNESS pricing engine
 *  Mirrors the existing matness.co system: prices live in the Supabase
 *  `pricing_tiers` table (cents, per currency), keyed by material × car_type ×
 *  layer. The real rows are embedded below as a fallback so the configurator is
 *  always correct even offline; at runtime we refresh from Supabase so the two
 *  sites stay in sync (single source of truth — no retyping).
 *
 *  Formula (identical to the live site):
 *    front_rear = base[material][carType][layer]
 *    boot       = base[boot]
 *    all        = round((front_rear + boot) * 0.95)   // -5% bundle
 * ========================================================================== */

export type CurrencyCode = "MYR" | "SGD" | "USD";
export type Material = "nappa" | "luxe";
export type CarType = "sedan" | "suv" | "mpv";
export type Layer = "dual" | "single";
export type Coverage = "front_rear" | "boot" | "all";

export type Tier = {
  material: string; // "nappa" | "luxe" | "boot"
  car_type: CarType | null;
  layer: Layer | null;
  label: string;
  myr: number; // cents
  sgd: number; // cents
  usd: number; // cents
};

export const CURRENCIES: Record<
  CurrencyCode,
  { symbol: string; locale: string; key: "myr" | "sgd" | "usd" }
> = {
  MYR: { symbol: "RM", locale: "ms-MY", key: "myr" },
  SGD: { symbol: "S$", locale: "en-SG", key: "sgd" },
  USD: { symbol: "US$", locale: "en-US", key: "usd" },
};

/** Live prices, pulled from the MATNESS Supabase `pricing_tiers` (cents). */
export const FALLBACK_TIERS: Tier[] = [
  { material: "nappa", car_type: "sedan", layer: null, label: "Nappa Leather — Sedan", myr: 259900, sgd: 79900, usd: 59900 },
  { material: "nappa", car_type: "suv", layer: null, label: "Nappa Leather — SUV", myr: 269900, sgd: 82900, usd: 61900 },
  { material: "nappa", car_type: "mpv", layer: "dual", label: "Nappa Leather — MPV (Dual Layer)", myr: 289900, sgd: 88900, usd: 66900 },
  { material: "nappa", car_type: "mpv", layer: "single", label: "Nappa Leather — MPV (Single Layer)", myr: 249900, sgd: 76900, usd: 57900 },
  { material: "luxe", car_type: "sedan", layer: null, label: "Luxe Leather — Sedan", myr: 125900, sgd: 38900, usd: 28900 },
  { material: "luxe", car_type: "suv", layer: null, label: "Luxe Leather — SUV", myr: 125900, sgd: 38900, usd: 28900 },
  { material: "luxe", car_type: "mpv", layer: "dual", label: "Luxe Leather — MPV (Dual Layer)", myr: 139900, sgd: 42900, usd: 31900 },
  { material: "luxe", car_type: "mpv", layer: "single", label: "Luxe Leather — MPV (Single Layer)", myr: 109900, sgd: 33900, usd: 25900 },
  { material: "boot", car_type: null, layer: null, label: "Boot Mat", myr: 32900, sgd: 10900, usd: 7900 },
];

export const BRANDS = [
  "Audi", "BMW", "Mercedes-Benz", "Porsche", "Tesla",
  "Range Rover", "Volkswagen", "Toyota", "Honda", "Ford",
] as const;

export const cents = (tier: Tier, cur: CurrencyCode) => tier[CURRENCIES[cur].key];

export function findTier(
  tiers: Tier[],
  material: string,
  carType: CarType | null,
  layer: Layer | null
): Tier | undefined {
  return tiers.find(
    (t) =>
      t.material === material &&
      (t.car_type ?? null) === (carType ?? null) &&
      (t.layer ?? null) === (layer ?? null)
  );
}

/** Format a cents amount in a currency, matching the live site's display. */
export function formatPrice(amountCents: number, cur: CurrencyCode): string {
  const { symbol, locale } = CURRENCIES[cur];
  const value = (amountCents / 100).toLocaleString(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${symbol} ${value}`;
}

/** Bundle price for "All included" — 5% off the set + boot, rounded to a clean
 *  whole currency unit (no stray RM 2,781.60 fractions on a luxury product). */
export function bundleAll(frontRear: number, boot: number): number {
  return Math.round(((frontRear + boot) * 0.95) / 100) * 100;
}

/** Apply a basis-point discount to a cents amount, rounded to a clean whole
 *  currency unit — same rule as bundleAll(), so no stray RM 2,781.60 lines.
 *
 *  Lives here rather than in dealers.ts because the dealer configurator (a
 *  CLIENT component) must round identically to the server, or a dealer sees one
 *  price and is charged another. dealers.ts re-exports it for server callers. */
export function applyDiscount(cents: number, bps: number): number {
  if (!bps || bps <= 0) return cents;
  const safe = Math.min(Math.max(bps, 0), 5000); // hard ceiling: 50% off
  return Math.round((cents * (10000 - safe)) / 10000 / 100) * 100;
}

export type Selection = {
  material: Material;
  carType: CarType | null;
  layer: Layer | null;
  coverage: Coverage;
};

/** Authoritative price (cents) for a selection in a currency. Used client-side
 *  for display AND server-side at checkout (never trust a client-sent amount). */
export function priceForSelection(
  tiers: Tier[],
  sel: Selection,
  cur: CurrencyCode
): { frontRear: number; boot: number; total: number } {
  const layer = sel.carType === "mpv" ? sel.layer ?? "dual" : null;
  const base = findTier(tiers, sel.material, sel.carType, layer);
  const bootTier = findTier(tiers, "boot", null, null);
  const frontRear = base ? cents(base, cur) : 0;
  const boot = bootTier ? cents(bootTier, cur) : 0;
  const total =
    sel.coverage === "boot"
      ? boot
      : sel.coverage === "all"
      ? bundleAll(frontRear, boot)
      : frontRear;
  return { frontRear, boot, total };
}

/** Estimated ready-by window — hand-made to order in ~5–7 working days. */
export function deliveryWindow(now: Date = new Date()): string {
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const start = new Date(now);
  start.setDate(start.getDate() + 7); // ~5 working days
  const end = new Date(now);
  end.setDate(end.getDate() + 11); // ~7 working days
  return `${fmt(start)} – ${fmt(end)}`;
}

/** Refresh tiers from Supabase (keeps both sites in sync). Falls back silently. */
export async function fetchTiers(): Promise<Tier[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return FALLBACK_TIERS;
  try {
    const res = await fetch(
      `${url}/rest/v1/pricing_tiers?select=material,car_type,layer,label,price_myr_cents,price_sgd_cents,price_usd_cents&active=eq.true&order=display_order`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: "no-store" }
    );
    if (!res.ok) return FALLBACK_TIERS;
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || rows.length === 0) return FALLBACK_TIERS;
    return rows.map((r) => ({
      material: String(r.material),
      car_type: (r.car_type as CarType | null) ?? null,
      layer: (r.layer as Layer | null) ?? null,
      label: String(r.label ?? ""),
      myr: Number(r.price_myr_cents ?? 0),
      sgd: Number(r.price_sgd_cents ?? 0),
      usd: Number(r.price_usd_cents ?? 0),
    }));
  } catch {
    return FALLBACK_TIERS;
  }
}
