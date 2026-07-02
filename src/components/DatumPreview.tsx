"use client";

import Image from "next/image";
import { useState } from "react";
import { WHATSAPP_NUMBER } from "@/lib/site";

/* ============================================================================
 *  DATUM — "The Atelier Spec System"  (non-destructive design preview)
 *  Precision-drawing meets bespoke tailoring. A graphite measurement baseline
 *  runs across each product view; Datum-Red leader lines terminate in mono
 *  callout chips. The laser-measured fit IS the brand.
 * ========================================================================== */

const VELLUM = "#F1F0EA"; // cool drafting ground
const INK = "#1A1916"; // graphite text
const RED = "#C8102E"; // the ONE signal / cutting-line colour
const PENCIL = "#8B8A80"; // secondary labels
const RULE = "#DEDCD2"; // grid / rules
const BRASS = "#A8843C"; // used very sparingly

const BASELINE = 70; // baseline position, % from top of the product view

/* Qualitative engineering callouts — never fake millimetres. */
const SPECS = [
  { tag: "EDGE-TO-EDGE", x: 21, y: 15, note: "Coverage runs wall to wall. No exposed carpet left at the sills or the tunnel." },
  { tag: "RAISED LIP", x: 52, y: 8, note: "A containment lip holds grit, salt and water before it ever reaches the floor." },
  { tag: "DEAD-PEDAL COVERED", x: 78, y: 23, note: "The footrest is mapped and wrapped — the detail universal mats always skip." },
  { tag: "LASER-CUT TO VIN", x: 35, y: 34, note: "Cut from your exact make, model and year. The fit, not the logo, is the brand." },
] as const;

const COLOURS = [
  { name: "Magma Red", code: "MAT-MG", hex: "#A41E2C", image: "/product/magma-red.jpg" },
  { name: "Bordeaux", code: "MAT-BX", hex: "#5A2230", image: "/product/bordeaux.jpg" },
  { name: "Ruby Red", code: "MAT-RB", hex: "#7A1020", image: "/product/bordeaux-alt.jpg" },
  { name: "Canyon Tan", code: "MAT-CT", hex: "#B0703A", image: "/product/canyon-tan.jpg" },
  { name: "Mocca Brown", code: "MAT-MC", hex: "#36231C", image: "/product/mocca-brown.jpg" },
  { name: "Silk Beige", code: "MAT-SB", hex: "#D9C7A8", image: "/product/silk-beige.jpg" },
  { name: "Classic Black", code: "MAT-CB", hex: "#1E1611", image: "/product/classic-black.jpg" },
] as const;

const GRID = `linear-gradient(${RULE}99 1px, transparent 1px), linear-gradient(90deg, ${RULE}99 1px, transparent 1px)`;

export default function DatumPreview({
  displayClass,
  bodyClass,
  monoClass,
}: {
  displayClass: string;
  bodyClass: string;
  monoClass: string;
}) {
  const [active, setActive] = useState(0); // spec stepper
  const [showAnno, setShowAnno] = useState(true); // annotations on/off
  const [sel, setSel] = useState(0); // colourway

  const c = COLOURS[sel];
  const heroMsg = "Hi MATNESS! I'd like a laser-measured, made-to-VIN leather mat set. My vehicle is: ";
  const colourMsg = `Hi MATNESS! I'd like a quote for a bespoke leather mat set in ${c.name} (${c.code}). My vehicle is: `;
  const wa = (m: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(m)}`;

  /* The shared annotation overlay (baseline + ticks + leader lines + chips). */
  const Overlay = () => (
    <div className="pointer-events-none absolute inset-0">
      {/* measurement baseline */}
      <div className="absolute left-0 right-0" style={{ top: `${BASELINE}%`, height: 1, background: INK }} />
      {Array.from({ length: 15 }).map((_, i) => (
        <div
          key={i}
          className="absolute"
          style={{ left: `${(i / 14) * 100}%`, top: `${BASELINE}%`, height: 6, width: 1, background: `${INK}99`, transform: "translateX(-50%)" }}
        />
      ))}
      <span className={`${monoClass} absolute text-[0.55rem] uppercase tracking-[0.2em]`} style={{ left: 6, top: `calc(${BASELINE}% + 9px)`, color: PENCIL }}>
        Datum · 0
      </span>
      <span className={`${monoClass} absolute text-[0.55rem] uppercase tracking-[0.2em]`} style={{ right: 6, top: `calc(${BASELINE}% + 9px)`, color: PENCIL }}>
        Ref
      </span>

      {showAnno &&
        SPECS.map((s, i) => {
          const on = i === active;
          return (
            <div key={s.tag}>
              <div className="absolute" style={{ left: `${s.x}%`, top: `${s.y}%`, height: `${BASELINE - s.y}%`, width: 1, background: on ? RED : `${PENCIL}aa` }} />
              <div className="absolute rounded-full" style={{ left: `${s.x}%`, top: `${BASELINE}%`, height: 7, width: 7, transform: "translate(-50%,-50%)", background: on ? RED : PENCIL }} />
              <div
                className={`${monoClass} absolute whitespace-nowrap px-2 py-1 text-[0.58rem] uppercase tracking-[0.16em]`}
                style={{
                  left: `${s.x}%`,
                  top: `${s.y}%`,
                  transform: "translate(-50%,-50%)",
                  background: on ? RED : VELLUM,
                  color: on ? VELLUM : INK,
                  border: `1px solid ${on ? RED : RULE}`,
                  boxShadow: on ? "0 2px 8px rgba(200,16,46,.25)" : "none",
                }}
              >
                {s.tag}
              </div>
            </div>
          );
        })}
    </div>
  );

  return (
    <div className={`${bodyClass} min-h-screen`} style={{ background: VELLUM, color: INK, backgroundImage: GRID, backgroundSize: "34px 34px" }}>
      {/* preview banner */}
      <div className={`${monoClass} flex items-center justify-between px-5 py-2 text-[0.62rem] uppercase tracking-[0.22em]`} style={{ background: INK, color: VELLUM }}>
        <span>Design Preview · DATUM — Atelier Spec System</span>
        <a href="/previews" className="underline underline-offset-2 opacity-80 hover:opacity-100">← all previews</a>
      </div>

      {/* header */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-10">
        <div className="relative h-7 w-28" aria-label="MATNESS">
          <Image src="/logo.png" alt="MATNESS" fill sizes="160px" className="object-contain object-left" />
        </div>
        <nav className={`${monoClass} hidden gap-7 text-[0.66rem] uppercase tracking-[0.2em] md:flex`} style={{ color: PENCIL }}>
          <span>Spec</span><span>Colourways</span><span>Atelier</span><span>Fitment</span>
        </nav>
        <a href={wa(heroMsg)} target="_blank" rel="noopener noreferrer" className={`${monoClass} px-4 py-2.5 text-[0.66rem] uppercase tracking-[0.18em]`} style={{ background: RED, color: VELLUM }}>
          Request Quote
        </a>
      </header>

      {/* HERO */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-4 sm:px-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14 lg:pt-8">
        <div>
          <div className={`${monoClass} flex items-center gap-3 text-[0.64rem] uppercase tracking-[0.28em]`} style={{ color: PENCIL }}>
            <span style={{ color: RED }}>◢</span>
            <span>Sheet 01 · Bespoke Fitment · KL / SG</span>
          </div>
          <h1 className={`${displayClass} mt-5 text-[3.1rem] font-extrabold leading-[0.92] tracking-[-0.02em] sm:text-[4.2rem] lg:text-[4.7rem]`}>
            Cut to your<br />exact car.
          </h1>
          <p className={`${monoClass} mt-5 text-[0.72rem] uppercase tracking-[0.34em]`} style={{ color: BRASS }}>
            Luxurious Inside Out
          </p>
          <p className="mt-6 max-w-md text-base leading-relaxed" style={{ color: `${INK}c4` }}>
            Dual-layer leather mats, laser-measured to your make, model and year, then
            hand-stitched to order. Every set is a drawing before it is a product.
          </p>

          {/* spec stepper */}
          <div className="mt-9 border-t pt-5" style={{ borderColor: RULE }}>
            <div className="flex items-center justify-between">
              <span className={`${monoClass} text-[0.62rem] uppercase tracking-[0.24em]`} style={{ color: PENCIL }}>
                Spec {String(active + 1).padStart(2, "0")} / {String(SPECS.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={() => setShowAnno((v) => !v)}
                className={`${monoClass} px-3 py-1.5 text-[0.6rem] uppercase tracking-[0.18em]`}
                style={{ border: `1px solid ${RULE}`, color: showAnno ? RED : PENCIL }}
              >
                {showAnno ? "Annotations · On" : "Annotations · Off"}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {SPECS.map((s, i) => {
                const on = i === active;
                return (
                  <button
                    key={s.tag}
                    type="button"
                    onClick={() => setActive(i)}
                    aria-pressed={on}
                    className={`${monoClass} min-h-[44px] px-3 py-2 text-[0.6rem] uppercase tracking-[0.14em] transition-colors`}
                    style={{ background: on ? RED : "transparent", color: on ? VELLUM : INK, border: `1px solid ${on ? RED : RULE}` }}
                  >
                    {s.tag}
                  </button>
                );
              })}
            </div>

            <p className="mt-4 min-h-[3rem] max-w-md text-sm leading-relaxed" style={{ color: `${INK}cc` }}>
              <span className={`${monoClass}`} style={{ color: RED }}>—— </span>
              {SPECS[active].note}
            </p>

            <a href={wa(heroMsg)} target="_blank" rel="noopener noreferrer" className={`${monoClass} mt-5 inline-flex min-h-[44px] items-center px-6 py-3 text-[0.7rem] uppercase tracking-[0.18em]`} style={{ background: INK, color: VELLUM }}>
              Start my fitment →
            </a>
          </div>
        </div>

        {/* annotated product view */}
        <figure className="relative aspect-[4/3] w-full overflow-hidden" style={{ border: `1px solid ${INK}`, background: VELLUM }}>
          <Image src="/product/magma-red.jpg" alt="MATNESS bespoke leather footwell mat, magma red" fill sizes="(min-width:1024px) 560px, 100vw" className="object-cover" priority />
          {/* corner registration marks */}
          <span className="absolute left-2 top-2" style={{ width: 12, height: 12, borderLeft: `1px solid ${RED}`, borderTop: `1px solid ${RED}` }} />
          <span className="absolute bottom-2 right-2" style={{ width: 12, height: 12, borderRight: `1px solid ${RED}`, borderBottom: `1px solid ${RED}` }} />
          <Overlay />
          <figcaption className={`${monoClass} absolute bottom-2 left-2 px-2 py-1 text-[0.55rem] uppercase tracking-[0.18em]`} style={{ background: `${VELLUM}e6`, color: INK }}>
            Fig. A · Driver footwell · {COLOURS[0].code}
          </figcaption>
        </figure>
      </section>

      {/* COLOURWAYS — spec table */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-10">
        <div className="flex items-end justify-between border-b pb-3" style={{ borderColor: INK }}>
          <h2 className={`${displayClass} text-2xl font-bold tracking-tight sm:text-3xl`}>Leather Schedule</h2>
          <span className={`${monoClass} text-[0.62rem] uppercase tracking-[0.22em]`} style={{ color: PENCIL }}>07 finishes · made to order</span>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
          {/* selectable spec rows */}
          <div>
            {COLOURS.map((col, i) => {
              const on = i === sel;
              return (
                <button
                  key={col.code}
                  type="button"
                  onClick={() => setSel(i)}
                  aria-pressed={on}
                  className="flex min-h-[44px] w-full items-center gap-4 border-b py-3 text-left transition-colors"
                  style={{ borderColor: RULE, background: on ? `${RED}0f` : "transparent" }}
                >
                  <span className="h-6 w-6 shrink-0" style={{ background: col.hex, border: `1px solid ${INK}33` }} />
                  <span className={`${monoClass} w-20 text-[0.64rem] uppercase tracking-[0.14em]`} style={{ color: on ? RED : PENCIL }}>{col.code}</span>
                  <span className={`flex-1 text-sm ${on ? "font-semibold" : ""}`}>{col.name}</span>
                  <span className={`${monoClass} text-[0.62rem] uppercase tracking-[0.12em]`} style={{ color: PENCIL }}>{col.hex}</span>
                  <span style={{ color: on ? RED : "transparent" }}>◂</span>
                </button>
              );
            })}
            <a href={wa(colourMsg)} target="_blank" rel="noopener noreferrer" className={`${monoClass} mt-6 inline-flex min-h-[44px] items-center px-6 py-3 text-[0.7rem] uppercase tracking-[0.18em]`} style={{ background: RED, color: VELLUM }}>
              Quote {c.name} →
            </a>
          </div>

          {/* preview of the selected finish */}
          <figure className="relative aspect-[4/3] w-full overflow-hidden self-start" style={{ border: `1px solid ${INK}` }}>
            <Image src={c.image} alt={`MATNESS leather footwell mat in ${c.name}`} fill sizes="(min-width:1024px) 560px, 100vw" className="object-cover" />
            <div className="absolute left-0 right-0" style={{ top: "76%", height: 1, background: INK }} />
            <div className="absolute" style={{ left: "30%", top: "44%", height: "32%", width: 1, background: RED }} />
            <div className="absolute rounded-full" style={{ left: "30%", top: "76%", height: 7, width: 7, transform: "translate(-50%,-50%)", background: RED }} />
            <span className={`${monoClass} absolute px-2 py-1 text-[0.58rem] uppercase tracking-[0.16em]`} style={{ left: "30%", top: "44%", transform: "translate(-50%,-50%)", background: RED, color: VELLUM }}>
              {c.code}
            </span>
            <figcaption className={`${monoClass} absolute bottom-2 left-2 px-2 py-1 text-[0.55rem] uppercase tracking-[0.16em]`} style={{ background: `${VELLUM}e6`, color: INK }}>
              {c.name} · full-grain
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ATELIER / founder proof */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-10">
        <div className="grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <figure className="relative aspect-[4/5] w-full overflow-hidden" style={{ border: `1px solid ${INK}` }}>
            <Image src="/founder/founder-swatches-face.jpg" alt="Jessie Kang, founder of MATNESS, with the leather swatch fan" fill sizes="(min-width:1024px) 440px, 100vw" className="object-cover" />
            <span className="absolute left-2 top-2" style={{ width: 12, height: 12, borderLeft: `1px solid ${RED}`, borderTop: `1px solid ${RED}` }} />
            <figcaption className={`${monoClass} absolute bottom-2 left-2 px-2 py-1 text-[0.55rem] uppercase tracking-[0.16em]`} style={{ background: `${VELLUM}e6`, color: INK }}>
              Fig. B · Colour-match · Atelier
            </figcaption>
          </figure>

          <div>
            <p className={`${monoClass} text-[0.64rem] uppercase tracking-[0.28em]`} style={{ color: RED }}>The Atelier</p>
            <h2 className={`${displayClass} mt-4 text-3xl font-bold leading-[1.02] tracking-tight sm:text-4xl`}>
              Drawn, measured, then hand-stitched.
            </h2>
            <p className="mt-5 max-w-lg text-base leading-relaxed" style={{ color: `${INK}c4` }}>
              MATNESS founder Jessie Kang treats every cabin as a drawing to be solved.
              The fit is laser-measured to your VIN, the leather colour-matched by hand,
              and the set built in five engineered layers — then delivered ready to drop in.
            </p>

            <dl className="mt-7 grid grid-cols-2 gap-px" style={{ background: RULE, border: `1px solid ${RULE}` }}>
              {[
                ["Measured to", "Exact VIN"],
                ["Construction", "5-layer build"],
                ["Lead time", "5–7 days"],
                ["Certified", "ISO · OEKO-TEX"],
              ].map(([k, v]) => (
                <div key={k} className="p-4" style={{ background: VELLUM }}>
                  <dt className={`${monoClass} text-[0.58rem] uppercase tracking-[0.2em]`} style={{ color: PENCIL }}>{k}</dt>
                  <dd className={`${monoClass} mt-1 text-[0.95rem] uppercase tracking-[0.06em]`} style={{ color: INK }}>{v}</dd>
                </div>
              ))}
            </dl>

            <blockquote className="mt-7 border-l-2 pl-4 text-lg italic leading-snug" style={{ borderColor: RED, color: INK }}>
              “Luxury is found in the details. Every material, every stitch, every finish matters.”
              <footer className={`${monoClass} mt-2 text-[0.62rem] not-italic uppercase tracking-[0.2em]`} style={{ color: PENCIL }}>
                — Jessie Kang · Founder
              </footer>
            </blockquote>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-10">
        <div className="relative overflow-hidden p-8 sm:p-14" style={{ border: `1px solid ${INK}`, background: INK, color: VELLUM }}>
          <span className="absolute right-4 top-4" style={{ width: 16, height: 16, borderRight: `1px solid ${RED}`, borderTop: `1px solid ${RED}` }} />
          <p className={`${monoClass} text-[0.64rem] uppercase tracking-[0.3em]`} style={{ color: BRASS }}>Fitment Request · No Deposit</p>
          <h2 className={`${displayClass} mt-4 max-w-2xl text-3xl font-bold leading-[1.0] tracking-tight sm:text-5xl`}>
            Send your car. Get the spec back.
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed" style={{ color: `${VELLUM}c0` }}>
            Tell us your make, model and year on WhatsApp. We confirm exact fitment and
            send a no-obligation quote — most replies within minutes during business hours.
          </p>
          <a href={wa(heroMsg)} target="_blank" rel="noopener noreferrer" className={`${monoClass} mt-8 inline-flex min-h-[44px] items-center px-7 py-4 text-[0.72rem] uppercase tracking-[0.18em]`} style={{ background: RED, color: VELLUM }}>
            Get my quote on WhatsApp →
          </a>
          <p className={`${monoClass} mt-4 text-[0.6rem] uppercase tracking-[0.18em]`} style={{ color: PENCIL }}>
            Free quote · Guaranteed fit · Hand-made in 5–7 days
          </p>
        </div>
        <p className={`${monoClass} mt-6 text-center text-[0.58rem] uppercase tracking-[0.22em]`} style={{ color: PENCIL }}>
          MATNESS · Luxurious Inside Out · Kuala Lumpur / Singapore
        </p>
      </section>
    </div>
  );
}
