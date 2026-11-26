"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  getCart, cartSubtotal, onCartChange, removeItem, setQty,
  type CartItem,
} from "@/lib/cart";
import { formatPrice } from "@/lib/pricing";
import { trackInitiateCheckout } from "@/lib/analytics";
import { WHATSAPP_NUMBER } from "@/lib/site";
import { PROMO_CODE, PROMO_LS } from "@/lib/promo";
import { INSTALL_FEE, locationsFor, mapsUrl, type InstallType } from "@/lib/install";
import { BG, SURFACE, SURFACE2, TEXT, SUB, LINE, BRASS, DATUM, ONDARK, ONLIGHT } from "@/components/v2/theme";
import { useSwatch } from "@/components/v2/SwatchProvider";

/* v2-native cart drawer — dark Maison-Swatch×Datum tokens, checkout button
 * recoloured by the active leather. No legacy gold-gradient globals. */
export default function Cart() {
  const { colour } = useSwatch();
  const [items, setItems] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [install, setInstall] = useState<InstallType>("self");
  const [locId, setLocId] = useState<string>("");

  useEffect(() => setMounted(true), []);
  useEffect(() => { const sync = () => setItems(getCart()); sync(); return onCartChange(sync); }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  // Derive from state (not localStorage) so the first client render matches the
  // server (empty) — reading localStorage during render causes a hydration
  // mismatch that tears down the whole page when the cart has items.
  const count = items.reduce((n, i) => n + i.qty, 0);
  const currency = items[0]?.currency ?? "MYR";
  const locations = locationsFor(currency);
  const installFee = INSTALL_FEE[currency] ?? 0;
  const shop = install === "shop" && locations.length > 0;
  const location = shop ? locations.find((l) => l.id === locId) : undefined;
  const subtotal = cartSubtotal(items) + (shop ? installFee : 0);
  const mono = { fontFamily: "var(--v2-mono)" };

  const checkout = async () => {
    if (items.length === 0 || busy) return;
    if (shop && !location) { setErr(true); return; }
    setBusy(true); setErr(false);
    // Fire before the fetch — the Stripe redirect can cancel in-flight pixel
    // requests if we wait for the response.
    trackInitiateCheckout(
      items.map((i) => ({ id: i.id, name: i.name, priceCents: i.priceCents, qty: i.qty })),
      currency
    );
    try {
      const promo =
        localStorage.getItem(PROMO_LS.armed) === "1" ? PROMO_CODE : undefined;
      const idempotencyKey = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
      const res = await fetch("/api/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency, idempotencyKey, promo,
          install: shop && location ? { type: "shop", locationId: location.id } : { type: "self" },
          items: items.map((i) => ({
          material: i.meta.material, carType: i.meta.carType, layer: i.meta.layer,
          coverage: i.meta.coverage, vehicle: i.meta.vehicle, name: i.name, qty: i.qty,
          colour: i.meta.colour, colourCode: i.meta.colourCode, image: i.meta.image,
        })) }),
      });
      const data = await res.json();
      if (data.url) { window.location.href = data.url; return; }
      if (data.whatsappUrl) { window.open(data.whatsappUrl, "_blank", "noopener"); return; }
      throw new Error("no destination");
    } catch {
      setErr(true);
    } finally { setBusy(false); }
  };

  return (
    <>
      <button
        type="button" onClick={() => setOpen(true)}
        aria-label={`Open cart (${count} item${count === 1 ? "" : "s"})`}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors"
        style={{ border: `1px solid ${LINE}`, color: TEXT }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
          <path d="M6 6h15l-1.5 9h-12L5 3H2" /><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" />
        </svg>
        {count > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[0.66rem] font-bold" style={{ background: colour.hex, color: colour.dark ? ONDARK : ONLIGHT }}>{count}</span>
        )}
      </button>

      {mounted && open && createPortal(
        <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Your cart">
          <div className="absolute inset-0" style={{ background: "rgba(0,0,0,.7)", backdropFilter: "blur(4px)" }} onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col shadow-2xl" style={{ background: BG, borderLeft: `1px solid ${LINE}`, color: TEXT }}>
            <div className="flex items-center justify-between p-5" style={{ borderBottom: `1px solid ${LINE}` }}>
              <h2 className="text-xl" style={{ fontFamily: "var(--v2-display)" }}>Your Build</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close cart" className="flex h-9 w-9 items-center justify-center rounded-full" style={{ border: `1px solid ${LINE}`, color: TEXT }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="h-5 w-5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <p style={{ color: SUB }}>Your cart is empty.</p>
                  <a href="/#configurator" onClick={() => setOpen(false)} className="mt-4 text-sm font-semibold" style={{ color: BRASS }}>Build your set →</a>
                </div>
              ) : (
                <ul className="space-y-4">
                  {items.map((it) => (
                    <li key={it.id} className="p-4" style={{ background: SURFACE, border: `1px solid ${LINE}`, borderRadius: 14 }}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold leading-snug">{it.name}</p>
                          <p className="mt-0.5 text-xs" style={{ color: SUB }}>{it.meta.vehicle}</p>
                        </div>
                        <button type="button" onClick={() => removeItem(it.id)} aria-label="Remove" style={{ color: SUB }}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" className="h-4 w-4" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                        </button>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => setQty(it.id, it.qty - 1)} aria-label="Decrease" className="flex h-7 w-7 items-center justify-center" style={{ border: `1px solid ${LINE}`, color: TEXT }}>−</button>
                          <span className="w-6 text-center text-sm">{it.qty}</span>
                          <button type="button" onClick={() => setQty(it.id, it.qty + 1)} aria-label="Increase" className="flex h-7 w-7 items-center justify-center" style={{ border: `1px solid ${LINE}`, color: TEXT }}>+</button>
                        </div>
                        <span className="text-lg" style={{ fontFamily: "var(--v2-display)" }}>{formatPrice(it.priceCents * it.qty, it.currency)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="p-5" style={{ borderTop: `1px solid ${LINE}`, background: SURFACE2 }}>
                {locations.length > 0 && (
                  <fieldset className="mb-4">
                    <legend className="mb-2 text-sm uppercase tracking-[0.2em]" style={{ ...mono, color: SUB }}>Installation</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {([["self", "Install myself", "Free"], ["shop", "Shop install", `+${formatPrice(installFee, currency)}`]] as const).map(([v, label, price]) => (
                        <label key={v} className="cursor-pointer p-3 text-sm" style={{ border: `1px solid ${install === v ? colour.hex : LINE}`, borderRadius: 12, background: SURFACE }}>
                          <input type="radio" name="install" value={v} checked={install === v} onChange={() => { setInstall(v); setErr(false); }} className="sr-only" />
                          <span className="block font-semibold">{label}</span>
                          <span className="block text-xs" style={{ color: SUB }}>{price}</span>
                        </label>
                      ))}
                    </div>
                    {shop && (
                      <div className="mt-3 space-y-2">
                        <p className="text-xs" style={{ color: SUB }}>Choose the shop nearest to you. We&rsquo;ll WhatsApp you to book an appointment once your mats are ready.</p>
                        {locations.map((l) => (
                          <label key={l.id} className="block cursor-pointer p-3 text-sm" style={{ border: `1px solid ${locId === l.id ? colour.hex : LINE}`, borderRadius: 12, background: SURFACE }}>
                            <input type="radio" name="install-location" value={l.id} checked={locId === l.id} onChange={() => { setLocId(l.id); setErr(false); }} className="sr-only" />
                            <span className="block font-semibold">{l.name}</span>
                            <span className="block text-xs" style={{ color: SUB }}>{l.address}</span>
                            <a href={mapsUrl(l)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs underline" style={{ color: BRASS }}>View on Google Maps ↗</a>
                          </label>
                        ))}
                      </div>
                    )}
                  </fieldset>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm uppercase tracking-[0.2em]" style={{ ...mono, color: SUB }}>{shop ? "Total incl. install" : "Subtotal"}</span>
                  <span className="text-2xl" style={{ fontFamily: "var(--v2-display)" }}>{formatPrice(subtotal, currency)}</span>
                </div>
                <button type="button" onClick={checkout} disabled={busy} className="mt-4 w-full rounded-full py-3.5 text-[0.78rem] uppercase tracking-[0.15em] disabled:opacity-50" style={{ ...mono, background: colour.hex, color: colour.dark ? ONDARK : ONLIGHT }}>
                  {busy ? "Securing checkout…" : "Checkout →"}
                </button>
                {err && shop && !location ? (
                  <p className="mt-3 text-center text-xs" style={{ color: DATUM }}>Please choose an installation shop.</p>
                ) : err && (
                  <p className="mt-3 text-center text-xs" style={{ color: DATUM }}>
                    Couldn&rsquo;t start checkout — please try again or{" "}
                    <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: TEXT }}>order on WhatsApp</a>.
                  </p>
                )}
                <p className="mt-3 text-center text-[0.66rem] uppercase tracking-[0.2em]" style={{ ...mono, color: SUB }}>🔒 Stripe · {currency === "MYR" ? "FPX · GrabPay · Card" : currency === "SGD" ? "PayNow · GrabPay · Card" : "Card"}</p>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
