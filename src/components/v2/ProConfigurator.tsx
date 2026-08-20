"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BRANDS, CURRENCIES, FALLBACK_TIERS, fetchTiers, formatPrice,
  priceForSelection, deliveryWindow, bundleAll, applyDiscount,
  type CarType, type CurrencyCode, type Coverage, type Layer, type Material, type Tier,
} from "@/lib/pricing";
import { addItem } from "@/lib/cart";
import { WHATSAPP_NUMBER } from "@/lib/site";
import {
  trackWhatsAppClick, trackViewContent, trackAddToCart, trackInitiateCheckout,
} from "@/lib/analytics";
import { BG, SURFACE, SURFACE2, TEXT, SUB, BRASS, DATUM, LINE, ONDARK, ONLIGHT, accentOnDark } from "./theme";
import { useSwatch, SwatchRail } from "./SwatchProvider";

const CAR_TYPES: { value: CarType; label: string; hint: string }[] = [
  { value: "sedan", label: "Sedan", hint: "Coupé · Saloon" },
  { value: "suv", label: "SUV", hint: "Crossover · 4×4" },
  { value: "mpv", label: "MPV", hint: "7-seat · Van" },
];
const COVERAGES: { value: Coverage; label: string; note: string }[] = [
  { value: "front_rear", label: "Front + Rear", note: "Full footwell set" },
  { value: "boot", label: "Boot Only", note: "Cargo mat" },
  { value: "all", label: "All Included", note: "Cabin + boot" },
];

/* Check glyph for the active option card. */
function Check() {
  return (
    <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full" style={{ background: accentOnDark }} aria-hidden>
      <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke={BG} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
    </span>
  );
}

/* `discountBps` puts the sheet into DEALER mode: every price shown is the
 * signed-in partner's tier price. The number is resolved server-side from a
 * verified session and passed in — it is never chosen by the client, and
 * /api/checkout re-derives it independently, so a tampered value changes the
 * display only and is corrected at checkout. */
export default function ProConfigurator({
  discountBps = 0,
  dealerLabel,
}: {
  discountBps?: number;
  dealerLabel?: string;
} = {}) {
  const { colour } = useSwatch();
  const sectionRef = useRef<HTMLElement | null>(null);
  const vehicleRef = useRef<HTMLDivElement | null>(null);

  const [tiers, setTiers] = useState<Tier[]>(FALLBACK_TIERS);
  const [currency, setCurrency] = useState<CurrencyCode>("MYR");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  // Price drivers default to a real config so a live price shows on first paint.
  const [carType, setCarType] = useState<CarType>("sedan");
  const [layer, setLayer] = useState<Layer>("dual");
  const [material, setMaterial] = useState<Material>("luxe");
  const [coverage, setCoverage] = useState<Coverage>("front_rear");

  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [err, setErr] = useState(false);
  const [flashVehicle, setFlashVehicle] = useState(false);
  const [secInView, setSecInView] = useState(false);
  const [lead, setLead] = useState("5–7 working days");
  const [cancelled, setCancelled] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => { fetchTiers().then(setTiers).catch(() => {}); }, []);
  useEffect(() => { setLead(deliveryWindow()); }, []);
  // Light region default (manual override always wins).
  useEffect(() => {
    const lang = navigator.language || "";
    if (/-SG/i.test(lang)) setCurrency("SGD");
  }, []);
  // Returning from a cancelled Stripe session — reassure, nothing is lost.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("checkout") === "cancelled") {
      setCancelled(true);
      history.replaceState(null, "", window.location.pathname + "#configurator");
    }
  }, []);
  // Sticky mobile buy bar visibility.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSecInView(e.isIntersecting), { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const years = useMemo(() => { const y = new Date().getFullYear(); return Array.from({ length: 11 }, (_, i) => y - i); }, []);

  const effLayer: Layer | null = carType === "mpv" ? layer : null;
  const ready = Boolean(brand && model.trim() && year);
  // Dealer pricing is applied to each computed TOTAL, in exactly the order
  // /api/checkout applies it (discount after the bundle maths, never before) —
  // otherwise the sheet would quote a price the server does not honour.
  const dp = (cents: number) => applyDiscount(cents, discountBps);
  const leatherPrice = (m: Material) =>
    dp(priceForSelection(tiers, { material: m, carType, layer: effLayer, coverage: "front_rear" }, currency).frontRear);
  const raw = priceForSelection(tiers, { material, carType, layer: effLayer, coverage }, currency);
  const sel = { frontRear: dp(raw.frontRear), boot: dp(raw.boot), total: dp(raw.total) };
  const covPrice = (c: Coverage) => (c === "boot" ? sel.boot : c === "all" ? dp(bundleAll(raw.frontRear, raw.boot)) : sel.frontRear);
  const saveAll = sel.frontRear + sel.boot - covPrice("all");
  const fromPrice = dp(priceForSelection(tiers, { material: "luxe", carType: "sedan", layer: null, coverage: "front_rear" }, currency).frontRear);

  const coverageLabel = COVERAGES.find((c) => c.value === coverage)?.label ?? "";
  const vehicleLabel = `${brand} ${model.trim()} ${year}${` · ${String(carType).toUpperCase()}`}${carType === "mpv" ? ` ${layer}-layer` : ""}`;
  const itemName = `${material === "nappa" ? "Nappa" : "Luxe"} — ${colour.name} — ${coverageLabel}`;
  const cartId = `tier::${material}::${carType}::${effLayer ?? "na"}::${coverage}::${colour.code}::${brand}::${model.trim()}::${year}`;

  // ViewContent — once per mount, the first time the order sheet is actually on
  // screen with a live price. Declared here (not with the other effects) because
  // the deps below are defined above this line.
  const viewed = useRef(false);
  useEffect(() => {
    if (!secInView || viewed.current) return;
    viewed.current = true;
    trackViewContent({ id: cartId, name: itemName, priceCents: sel.total }, currency);
  }, [secInView, cartId, itemName, sel.total, currency]);

  const newKey = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
  const itemPayload = () => ({
    material, carType, layer: effLayer, coverage, coverageLabel,
    vehicle: `${vehicleLabel} · ${colour.name}`, name: itemName,
    colour: colour.name, colourCode: colour.code, image: colour.image,
  });
  const waSpec = () =>
    `Hi MATNESS! I'd like these mats:\n• ${material === "nappa" ? "Nappa" : "Luxe"} ${colour.name} (${colour.code})\n• ${coverageLabel}\n• ${formatPrice(sel.total, currency)} (${currency})\n\nMy vehicle is: ${ready ? vehicleLabel : "(make/model/year) "}`;

  const requireVehicle = () => {
    setFlashVehicle(true);
    vehicleRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => setFlashVehicle(false), 2200);
  };

  const addToCart = () => {
    if (!ready) return requireVehicle();
    addItem({ id: cartId, name: itemName, priceCents: sel.total, currency, meta: { vehicle: `${vehicleLabel} · ${colour.name}`, material, carType, layer: effLayer, coverage, colour: colour.name, colourCode: colour.code, image: colour.image } });
    trackAddToCart({ id: cartId, name: itemName, priceCents: sel.total }, currency);
    setAdded(true); setTimeout(() => setAdded(false), 1800);
  };

  const buyNow = async () => {
    if (busy) return;
    if (!ready) return requireVehicle();
    setBusy(true); setErr(false);
    // Fire before the fetch — the Stripe redirect can cancel in-flight pixel
    // requests if we wait for the response.
    trackInitiateCheckout([{ id: cartId, name: itemName, priceCents: sel.total }], currency);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency, idempotencyKey: newKey(), items: [itemPayload()] }),
      });
      const data = await res.json();
      if (data.url) { window.location.href = data.url; return; }
      if (data.whatsappUrl) { window.open(data.whatsappUrl, "_blank", "noopener"); return; }
      throw new Error("no destination");
    } catch {
      setErr(true); // never drop the lead — offer the WhatsApp fallback below
    } finally { setBusy(false); }
  };

  const mono = { fontFamily: "var(--v2-mono)" };
  const serif = { fontFamily: "var(--v2-display)" };
  const field: React.CSSProperties = { background: SURFACE, border: `1px solid ${LINE}`, color: TEXT };
  const opt = (active: boolean): React.CSSProperties => ({
    position: "relative",
    border: `1px solid ${active ? "transparent" : LINE}`,
    background: active ? SURFACE2 : SURFACE,
    boxShadow: active ? `0 0 0 1.5px ${accentOnDark}` : "none",
    transition: "box-shadow .2s, background .2s",
  });
  const stepLabel = (n: string, t: string) => (
    <p className="mb-2.5 flex items-center gap-2 text-[0.66rem] uppercase tracking-[0.2em]" style={{ ...mono, color: SUB }}>
      <span style={{ color: DATUM }}>{n}</span> {t}
    </p>
  );
  const payMarks = currency === "MYR" ? ["FPX", "GrabPay", "Visa", "Mastercard"] : currency === "SGD" ? ["PayNow", "GrabPay", "Visa", "Mastercard"] : ["Visa", "Mastercard", "Amex"];

  const buyText = busy ? "Securing checkout…" : ready ? `Buy in ${colour.name} · ${formatPrice(sel.total, currency)}` : `Buy · ${formatPrice(sel.total, currency)}`;

  return (
    <section ref={sectionRef} id="configurator" className="relative px-5 py-20 sm:px-8 sm:py-28" style={{ background: "rgba(18,14,8,0.9)", backdropFilter: "blur(6px)", color: TEXT, borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[0.7rem] uppercase tracking-[0.3em]" style={{ ...mono, color: DATUM }}>{dealerLabel ? "Partner Order Sheet" : "The Order Sheet · Build & Buy"}</p>
            {dealerLabel && (
              <p className="mt-2 inline-block rounded-full px-3 py-1 text-[0.62rem] uppercase tracking-[0.18em]" style={{ ...mono, border: `1px solid ${BRASS}66`, color: BRASS }}>
                {dealerLabel} pricing applied
              </p>
            )}
            <h2 className="mt-3 text-[2.3rem] leading-[1.02] sm:text-5xl" style={serif}>Tailored to your vehicle. Made exclusively to order.</h2>
            <p className="mt-2 text-sm" style={{ color: SUB }}>Bespoke sets from <span style={{ color: accentOnDark }}>{formatPrice(fromPrice, currency)}</span> · laser-measured · made to order.</p>
          </div>
          <div className="inline-flex overflow-hidden rounded-full" style={{ border: `1px solid ${LINE}` }} role="radiogroup" aria-label="Currency">
            {(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => (
              <button key={c} type="button" role="radio" aria-checked={currency === c} onClick={() => setCurrency(c)} className="px-3.5 py-2 text-[0.7rem] uppercase tracking-widest"
                style={{ ...mono, background: currency === c ? TEXT : "transparent", color: currency === c ? BG : SUB }}>{c}</button>
            ))}
          </div>
        </div>

        {cancelled && (
          <div className="mt-6 flex items-center gap-3 rounded-xl px-4 py-3 text-sm" style={{ border: `1px solid ${BRASS}`, background: SURFACE, color: TEXT }}>
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: BRASS }} />
            Your build is saved — pick up right where you left off whenever you&rsquo;re ready.
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:mt-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          {/* ---- order summary: preview + live price + spec ---- */}
          <div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl sm:aspect-[4/3]" style={{ boxShadow: "0 40px 90px -50px #000" }}>
              <Image src={colour.image} alt={`MATNESS ${colour.name} mats`} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
              <span className="absolute left-3 top-3 px-2 py-1 text-[0.6rem] uppercase tracking-[0.18em]" style={{ ...mono, background: "rgba(20,16,9,0.82)", color: TEXT, border: `1px solid ${DATUM}` }}>
                {material === "nappa" ? "Nappa" : "Luxe"} · {colour.name} · {colour.code}
              </span>
              <span className="absolute bottom-3 left-3 px-2 py-1 text-[0.58rem] uppercase tracking-[0.18em]" style={{ ...mono, background: "rgba(20,16,9,0.7)", color: SUB, border: `1px solid ${LINE}` }}>
                {coverageLabel}
              </span>
            </div>

            {/* the payoff */}
            <div className="mt-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-[0.66rem] uppercase tracking-[0.24em]" style={{ ...mono, color: SUB }}>Your build</p>
                <p key={sel.total} className="mt-1 leading-none price-pop" style={{ ...serif, color: accentOnDark, fontSize: "clamp(2.6rem,7vw,3.6rem)" }}>{formatPrice(sel.total, currency)}</p>
              </div>
              {coverage === "all" && saveAll > 0 && (
                <div className="text-right">
                  <p className="text-sm line-through" style={{ color: SUB }}>{formatPrice(sel.frontRear + sel.boot, currency)}</p>
                  <p className="text-[0.66rem] uppercase tracking-[0.16em]" style={{ ...mono, color: DATUM }}>Save {formatPrice(saveAll, currency)}</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs" style={{ color: SUB }}>Made to order · ready by {lead} · prices include SST where applicable.</p>

            <div className="mt-5 hidden grid-cols-2 gap-px overflow-hidden rounded-xl sm:grid" style={{ background: LINE }}>
              {[
                ["Vehicle", ready ? vehicleLabel : "Add your car below"],
                ["Leather", `${material === "nappa" ? "Nappa" : "Luxe"} · ${colour.name}`],
                ["Coverage", coverageLabel],
                ["Lead time", lead],
              ].map(([k, v]) => (
                <div key={k} className="p-3" style={{ background: SURFACE }}>
                  <p className="text-[0.6rem] uppercase tracking-[0.2em]" style={{ ...mono, color: SUB }}>{k}</p>
                  <p className="mt-0.5 text-sm" style={{ color: ready || k !== "Vehicle" ? TEXT : SUB }}>{v}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ---- the build ---- */}
          <div>
            {/* ① body type */}
            {stepLabel("01", "Body type")}
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Body type">
              {CAR_TYPES.map((t) => (
                <button key={t.value} type="button" role="radio" aria-checked={carType === t.value} onClick={() => setCarType(t.value)} className="min-h-[60px] rounded-xl px-3 py-3 text-left" style={opt(carType === t.value)}>
                  {carType === t.value && <Check />}
                  <span className="block text-sm font-semibold" style={{ color: TEXT }}>{t.label}</span>
                  <span className="block text-[0.62rem]" style={{ color: SUB }}>{t.hint}</span>
                </button>
              ))}
            </div>
            {carType === "mpv" && (
              <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="MPV row configuration">
                {(["dual", "single"] as Layer[]).map((l) => (
                  <button key={l} type="button" role="radio" aria-checked={layer === l} onClick={() => setLayer(l)} className="min-h-[44px] rounded-xl px-4 py-2.5 text-left text-sm capitalize" style={opt(layer === l)}>
                    {layer === l && <Check />}{l} · 3 rows
                  </button>
                ))}
              </div>
            )}

            {/* ② leather grade */}
            <div className="mt-6">{stepLabel("02", "Leather grade")}</div>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Leather grade">
              {([["luxe", "Luxe Leather", "Signature choice", "Premium Synthetic Leather"], ["nappa", "Genuine Nappa Leather", "Most popular", ""]] as [Material, string, string, string][]).map(([m, lbl, tag, sub]) => (
                <button key={m} type="button" role="radio" aria-checked={material === m} onClick={() => setMaterial(m)} className="rounded-xl px-5 py-4 text-left" style={opt(material === m)}>
                  {material === m && <Check />}
                  <span className="inline-block rounded-full px-2 py-0.5 text-[0.54rem] uppercase tracking-[0.16em]" style={{ ...mono, color: BG, background: m === "nappa" ? accentOnDark : BRASS }}>{tag}</span>
                  <span className="mt-2 block text-[0.66rem] uppercase tracking-[0.18em]" style={{ ...mono, color: SUB }}>{lbl}</span>
                  {sub && <span className="mt-0.5 block text-[0.6rem]" style={{ color: SUB }}>{sub}</span>}
                  <span className="mt-0.5 block text-2xl" style={serif}>{formatPrice(leatherPrice(m), currency)}</span>
                </button>
              ))}
            </div>

            {/* ③ colour */}
            <div className="mt-6">{stepLabel("03", "Leather colour")}</div>
            <SwatchRail size={40} />

            {/* ④ coverage */}
            <div className="mt-6">{stepLabel("04", "Coverage")}</div>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Coverage">
              {COVERAGES.map((c) => (
                <button key={c.value} type="button" role="radio" aria-checked={coverage === c.value} onClick={() => setCoverage(c.value)} className="min-h-[78px] rounded-xl px-3 py-3 text-left" style={opt(coverage === c.value)}>
                  {coverage === c.value && <Check />}
                  <span className="block text-[0.62rem] uppercase tracking-wide" style={{ ...mono, color: SUB }}>{c.label}</span>
                  <span className="mt-1 block text-sm" style={{ color: TEXT }}>{formatPrice(covPrice(c.value), currency)}</span>
                  {c.value === "all" && saveAll > 0 ? (
                    <span className="mt-0.5 block text-[0.56rem] uppercase tracking-wide" style={{ ...mono, color: DATUM }}>Save {formatPrice(saveAll, currency)}</span>
                  ) : (
                    <span className="mt-0.5 block text-[0.56rem]" style={{ color: SUB }}>{c.note}</span>
                  )}
                </button>
              ))}
            </div>

            {/* ⑤ confirm vehicle */}
            <div ref={vehicleRef} className="mt-6 rounded-xl p-4" style={{ border: `1px solid ${flashVehicle ? DATUM : LINE}`, background: flashVehicle ? SURFACE2 : "transparent", transition: "border-color .3s, background .3s" }}>
              {stepLabel("05", ready ? "Your car ✓" : "Your car — so we measure it right")}
              <div className="grid gap-3">
                <select value={brand} onChange={(e) => setBrand(e.target.value)} className="rounded-lg px-4 py-3.5 text-base" style={field} aria-label="Brand">
                  <option value="">Select brand</option>{BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="Model (e.g. X5, C-Class)" className="rounded-lg px-4 py-3.5 text-base" style={field} aria-label="Model" />
                <select value={year} onChange={(e) => setYear(e.target.value)} className="rounded-lg px-4 py-3.5 text-base" style={field} aria-label="Year">
                  <option value="">Year</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>

            {/* CTAs */}
            <button type="button" onClick={buyNow} disabled={busy} className="mt-5 min-h-[56px] w-full rounded-full text-[0.82rem] uppercase tracking-[0.14em] disabled:opacity-70" style={{ ...mono, background: colour.hex, color: colour.dark ? ONDARK : ONLIGHT, transition: "background .4s", boxShadow: `0 18px 40px -22px ${colour.hex}` }}>
              {buyText} {!busy && "→"}
            </button>
            <button type="button" onClick={addToCart} className="mt-3 min-h-[48px] w-full rounded-full text-[0.76rem] uppercase tracking-[0.14em]" style={{ ...mono, border: `1.5px solid ${TEXT}`, color: TEXT }}>
              {added ? "Added to cart ✓" : "Add to cart"}
            </button>

            {err && (
              <p className="mt-3 text-center text-xs" style={{ color: DATUM }}>
                Couldn&rsquo;t start checkout.{" "}
                <a href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waSpec())}`} target="_blank" rel="noopener noreferrer" onClick={() => trackWhatsAppClick("configurator-error")} className="underline" style={{ color: TEXT }}>Order on WhatsApp →</a>
              </p>
            )}

            <a href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waSpec())}`} target="_blank" rel="noopener noreferrer" onClick={() => trackWhatsAppClick("configurator")} className="mt-3 block text-center text-[0.7rem] uppercase tracking-[0.14em]" style={{ ...mono, color: SUB }}>
              Not sure it fits? Chat on WhatsApp →
            </a>

            {/* trust cluster */}
            <div className="mt-5 border-t pt-4" style={{ borderColor: LINE }}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[0.62rem] uppercase tracking-[0.12em]" style={{ ...mono, color: SUB }}>
                {payMarks.map((m, i) => (
                  <span key={m} className="flex items-center gap-2">{i > 0 && <span style={{ color: LINE }}>·</span>}{m}</span>
                ))}
                <span className="flex items-center gap-2"><span style={{ color: LINE }}>·</span><span style={{ color: accentOnDark }}>🔒 Stripe</span></span>
              </div>
              <p className="mt-2.5 text-[0.66rem] leading-relaxed" style={{ color: SUB }}>
                Perfect-fit guarantee — doesn&rsquo;t fit, we remake it free · Worldwide shipping.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* sticky mobile buy bar — portaled to <body> so it's viewport-fixed, not
          trapped inside this section's backdrop-filter containing block. */}
      {mounted && createPortal(
        <div className={`fixed inset-x-0 bottom-0 z-[55] lg:hidden transition-transform duration-300 ${secInView ? "translate-y-0" : "translate-y-full"}`}
          style={{ background: "rgba(20,16,9,0.96)", backdropFilter: "blur(8px)", borderTop: `1px solid ${LINE}`, paddingBottom: "env(safe-area-inset-bottom)" }}>
          <div className="flex items-center gap-3 px-4 py-3">
            <span className="h-7 w-7 shrink-0 rounded-full" style={{ background: colour.hex, boxShadow: "inset 0 1px 2px rgba(255,255,255,.25), inset 0 -2px 3px rgba(0,0,0,.4)" }} />
            <span className="leading-tight">
              <span className="block text-[0.58rem] uppercase tracking-[0.16em]" style={{ ...mono, color: SUB }}>{coverageLabel}</span>
              <span className="block text-base" style={{ ...serif, color: accentOnDark }}>{formatPrice(sel.total, currency)}</span>
            </span>
            <button type="button" onClick={buyNow} disabled={busy} className="ml-auto inline-flex h-12 items-center rounded-full px-6 text-[0.74rem] uppercase tracking-[0.12em] disabled:opacity-70" style={{ ...mono, background: colour.hex, color: colour.dark ? ONDARK : ONLIGHT, transition: "background .4s" }}>
              {busy ? "…" : ready ? "Buy →" : "Build →"}
            </button>
          </div>
        </div>,
        document.body
      )}

      <style>{`.price-pop{animation:pricePop .35s ease}@keyframes pricePop{from{opacity:.35;transform:translateY(3px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.price-pop{animation:none}}`}</style>
    </section>
  );
}
