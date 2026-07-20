"use client";

import Image from "next/image";
import { useState } from "react";
import { WHATSAPP_NUMBER } from "@/lib/site";

/* ============================================================================
 *  LEATHER MAISON — "The Saddle-Stitch Seam"
 *  Full-bleed leather colour fields joined by ONE divider system: a thick,
 *  slanted, two-tone hand-stitch in Bone Thread with punched needle-holes.
 * ========================================================================== */

const OXBLOOD = "#4D1626"; // PRIMARY field + money CTA
const ESPRESSO = "#221A14"; // warm brown-black ink (never pure black)
const SILK = "#EAE0CE"; // light ground + text on dark fields
const TAN = "#A9734A"; // secondary panels / hover
const BONE = "#CDBBA0"; // the thread + all mono captions
const BRASS = "#997A3B"; // RESERVED — badge only

type Colour = { name: string; hex: string; image: string };
const COLOURS: Colour[] = [
  { name: "Magma Red", hex: "#A41E2C", image: "/product/magma-red.jpg" },
  { name: "Bordeaux", hex: "#5A2230", image: "/product/bordeaux.jpg" },
  { name: "Ruby Red", hex: "#7A1020", image: "/product/bordeaux-alt.jpg" },
  { name: "Canyon Tan", hex: "#B0703A", image: "/product/canyon-tan.jpg" },
  { name: "Mocca Brown", hex: "#36231C", image: "/product/mocca-brown.jpg" },
  { name: "Silk Beige", hex: "#D9C7A8", image: "/product/silk-beige.jpg" },
  { name: "Classic Black", hex: "#1E1611", image: "/product/classic-black.jpg" },
];

/* THE SIGNATURE — a saddle-stitch SEAM joining two colour fields. */
function Seam({ top, bottom }: { top: string; bottom: string }) {
  return (
    <div className="relative w-full select-none" aria-hidden="true">
      <div className="flex h-7 w-full flex-col">
        <div className="w-full flex-1" style={{ background: top }} />
        <div className="w-full flex-1" style={{ background: bottom }} />
      </div>
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 h-4 -translate-y-1/2"
        style={{ backgroundImage: `repeating-linear-gradient(64deg, ${BONE} 0 5px, transparent 5px 17px), repeating-linear-gradient(64deg, transparent 0 9px, ${TAN} 9px 12px, transparent 12px 17px)` }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2"
        style={{ backgroundImage: `radial-gradient(circle, ${ESPRESSO} 0 1.2px, transparent 1.6px)`, backgroundSize: "17px 100%", backgroundPosition: "center", opacity: 0.55 }}
      />
    </div>
  );
}

export default function LeatherMaisonPreview({
  displayClass,
  bodyClass,
  monoClass,
}: {
  displayClass: string;
  bodyClass: string;
  monoClass: string;
}) {
  const [sel, setSel] = useState(0);
  const [lifted, setLifted] = useState(false);
  const c = COLOURS[sel];

  const wa = (m: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(m)}`;
  const quoteHref = wa("Hi MATNESS! I'd like a bespoke quote for dual-layer leather mats. My vehicle is: ");
  const colourHref = wa(`Hi MATNESS! I'd like a bespoke set in ${c.name}. My vehicle is: `);
  const label = `${monoClass} text-[0.62rem] uppercase tracking-[0.32em]`;

  return (
    <div className={`${bodyClass} min-h-screen`} style={{ background: SILK, color: ESPRESSO }}>
      {/* preview banner */}
      <div className={`${monoClass} flex items-center justify-between px-5 py-2 text-[0.6rem] uppercase tracking-[0.28em]`} style={{ background: ESPRESSO, color: BONE }}>
        <span>Preview · Leather Maison — The Saddle-Stitch Seam</span>
        <a href="/previews" className="underline underline-offset-2 opacity-80 hover:opacity-100">← all previews</a>
      </div>

      {/* NAV — espresso ink, seam underline */}
      <header className="flex items-center justify-between px-5 py-4 sm:px-8" style={{ background: ESPRESSO }}>
        <div className="flex items-center gap-3">
          <span className="relative block h-7 w-7 shrink-0">
            <Image src="/logo.png" alt="MATNESS" fill sizes="28px" className="object-contain" />
          </span>
          <span className={`${displayClass} text-xl tracking-tight`} style={{ color: SILK }}>MATNESS</span>
        </div>
        <nav className={`${monoClass} hidden gap-8 text-[0.62rem] uppercase tracking-[0.24em] md:flex`} style={{ color: BONE }}>
          <span>Colourways</span><span>The Build</span><span>Atelier</span>
        </nav>
        <a href={quoteHref} target="_blank" rel="noopener noreferrer" className={`${monoClass} inline-flex min-h-[44px] items-center rounded-sm px-5 text-[0.62rem] uppercase tracking-[0.2em]`} style={{ background: OXBLOOD, color: SILK }}>WhatsApp</a>
      </header>
      <Seam top={ESPRESSO} bottom={OXBLOOD} />

      {/* HERO — oxblood field, dossier spine, image bleed */}
      <section className="relative" style={{ background: OXBLOOD }}>
        <div className="pointer-events-none absolute inset-y-0 left-3 z-10 hidden items-center lg:flex">
          <span className={`${monoClass} text-[0.58rem] uppercase tracking-[0.4em]`} style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", color: BONE }}>
            ATELIER · KUALA LUMPUR · SINGAPORE · MADE TO ORDER
          </span>
        </div>
        <div className="grid items-stretch lg:grid-cols-2">
          <div className="px-6 py-16 sm:px-10 lg:py-24 lg:pl-20">
            <p className={label} style={{ color: BONE }}>Bespoke Dual-Layer Leather · KL ⟷ SG</p>
            <h1 className={`${displayClass} mt-6 text-[3.1rem] leading-[0.94] tracking-[-0.015em] sm:text-[4.4rem] lg:text-[5.2rem]`} style={{ color: SILK }}>
              Luxurious<br />Inside <span className="italic" style={{ color: BONE }}>Out.</span>
            </h1>
            <p className="mt-7 max-w-[46ch] text-base leading-relaxed sm:text-lg" style={{ color: `${SILK}cc` }}>
              Hand-stitched leather mats over a sculpted coil base — laser-measured to your exact make, model and year, then made to order in the atelier.
            </p>
            <div className={`${monoClass} mt-8 flex flex-wrap gap-x-5 gap-y-2 border-y py-3 text-[0.58rem] uppercase tracking-[0.22em]`} style={{ borderColor: `${BONE}55`, color: BONE }}>
              <span>Full-Grain Nappa</span><span>Saddle-Stitched</span><span>5–7 Day Build</span><span>OEKO-TEX®</span>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <a href={quoteHref} target="_blank" rel="noopener noreferrer" className={`${monoClass} inline-flex min-h-[44px] items-center rounded-sm px-7 text-[0.72rem] uppercase tracking-[0.16em]`} style={{ background: SILK, color: OXBLOOD }}>
                Commission on WhatsApp →
              </a>
              {/* Aged Brass badge — the ONLY brass element */}
              <span className={`${monoClass} flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full text-center text-[0.46rem] uppercase leading-tight tracking-[0.12em]`} style={{ color: ESPRESSO, border: `1.5px solid ${BRASS}`, background: `radial-gradient(circle at 35% 30%, ${BONE}, ${BRASS})`, boxShadow: "inset 0 1px 2px rgba(255,255,255,.4), 0 2px 8px rgba(0,0,0,.3)" }}>
                Est · KL/SG<br />Made to Order
              </span>
            </div>
          </div>
          <div className="relative aspect-[4/5] w-full lg:aspect-auto lg:min-h-full">
            <Image src="/founder/founder-swatches-face.jpg" alt="MATNESS founder Jessie Kang holding a fan of leather colour swatches" fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
            <div className="absolute inset-0" style={{ background: `linear-gradient(110deg, ${OXBLOOD} 2%, transparent 38%)` }} />
          </div>
        </div>
      </section>
      <Seam top={OXBLOOD} bottom={SILK} />

      {/* COLOURWAY + DUAL-LAYER CORNER-LIFT — silk ground */}
      <section className="px-6 py-16 sm:px-10 sm:py-24" style={{ background: SILK }}>
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className={label} style={{ color: TAN }}>The Seven Leathers</p>
            <h2 className={`${displayClass} mt-4 text-[2.5rem] leading-[1.02] sm:text-5xl`} style={{ color: ESPRESSO }}>
              Choose your hide.<br /><span className="italic">Lift the tongue.</span>
            </h2>
            <p className="mt-5 max-w-[46ch] text-base leading-relaxed" style={{ color: `${ESPRESSO}cc` }}>
              Every set is two layers: a hand-stitched leather face over a fitted coil base. Tap the card to lift the corner and flash the coil beneath.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {COLOURS.map((col, i) => (
                <button key={col.name} type="button" onClick={() => setSel(i)} aria-label={col.name} aria-pressed={i === sel} className="h-11 w-11 rounded-full transition-transform" style={{ background: col.hex, transform: i === sel ? "scale(1.12)" : "scale(1)", boxShadow: i === sel ? `0 0 0 2px ${SILK}, 0 0 0 3.5px ${ESPRESSO}` : "inset 0 -2px 5px rgba(0,0,0,.3)" }} />
              ))}
            </div>
            <p className={`${monoClass} mt-4 text-[0.62rem] uppercase tracking-[0.26em]`} style={{ color: `${ESPRESSO}aa` }}>
              {String(sel + 1).padStart(2, "0")} / {String(COLOURS.length).padStart(2, "0")} · {c.name}
            </p>
          </div>
          <div>
            <button type="button" onClick={() => setLifted((v) => !v)} aria-pressed={lifted} className="relative aspect-[4/3] w-full overflow-hidden rounded-md text-left" style={{ background: ESPRESSO, boxShadow: "0 32px 60px -38px rgba(34,26,20,.7)" }}>
              <Image src="/cabin/cabin-03.jpg" alt="Fitted coil base layer beneath the leather" fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
              <Image src={c.image} alt={`${c.name} hand-stitched leather top layer`} fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover transition-transform duration-500 ease-out" style={{ transform: lifted ? "rotate(-5deg) translateY(-9%)" : "none", transformOrigin: "100% 100%" }} />
              <span className={`${monoClass} absolute bottom-3 left-3 rounded-sm px-3 py-1.5 text-[0.58rem] uppercase tracking-[0.2em]`} style={{ background: ESPRESSO, color: BONE }}>
                {lifted ? "Coil base · tap to close" : "Tap to lift the tongue"}
              </span>
            </button>
            <Seam top={SILK} bottom={SILK} />
          </div>
        </div>
      </section>
      <Seam top={SILK} bottom={ESPRESSO} />

      {/* ATELIER / FOUNDER — espresso ink */}
      <section className="px-6 py-16 sm:px-10 sm:py-24" style={{ background: ESPRESSO }}>
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md">
            <Image src="/founder/founder-fan.jpg" alt="Jessie Kang presenting the full MATNESS leather range" fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
          </div>
          <div>
            <p className={label} style={{ color: BONE }}>The Atelier · Jessie Kang</p>
            <blockquote className={`${displayClass} mt-5 text-[2.1rem] leading-[1.12] sm:text-[2.6rem]`} style={{ color: SILK }}>
              “Luxury is found in the details — every material, every stitch, every finish matters.”
            </blockquote>
            <p className="mt-6 max-w-[46ch] text-base leading-relaxed" style={{ color: `${SILK}bb` }}>
              MATNESS is cut and stitched to order between Kuala Lumpur and Singapore. No universal mats, no shortcuts — only a bespoke set built around your car, and yours alone.
            </p>
            <div className={`${monoClass} mt-8 grid grid-cols-3 gap-4 border-t pt-5 text-[0.58rem] uppercase tracking-[0.18em]`} style={{ borderColor: `${BONE}44`, color: BONE }}>
              <span>30+ Marques<br />Fitted</span><span>5-Layer<br />Build</span><span>ISO 9001<br />Certified</span>
            </div>
          </div>
        </div>
      </section>
      <Seam top={ESPRESSO} bottom={OXBLOOD} />

      {/* FINAL CTA — oxblood money field */}
      <section className="px-6 py-20 text-center sm:px-10 sm:py-28" style={{ background: OXBLOOD }}>
        <p className={label} style={{ color: BONE }}>Made to Order · No Deposit to Quote</p>
        <h2 className={`${displayClass} mx-auto mt-5 max-w-3xl text-[2.6rem] leading-[1.02] sm:text-6xl`} style={{ color: SILK }}>
          Give the floor the same standard as the drive.
        </h2>
        <a href={colourHref} target="_blank" rel="noopener noreferrer" className={`${monoClass} mt-9 inline-flex min-h-[44px] items-center rounded-sm px-9 text-[0.74rem] uppercase tracking-[0.16em]`} style={{ background: SILK, color: OXBLOOD }}>
          Commission {c.name} on WhatsApp →
        </a>
        <p className={`${monoClass} mt-5 text-[0.58rem] uppercase tracking-[0.22em]`} style={{ color: `${BONE}cc` }}>
          Free quote · Guaranteed fit · Hand-made in 5–7 days
        </p>
      </section>
      <Seam top={OXBLOOD} bottom={ESPRESSO} />

      {/* footer */}
      <footer className={`${monoClass} flex flex-col items-center justify-between gap-3 px-6 py-7 text-[0.58rem] uppercase tracking-[0.22em] sm:flex-row sm:px-10`} style={{ background: ESPRESSO, color: BONE }}>
        <span style={{ color: SILK }}>MATNESS — Luxurious Inside Out</span>
        <span>Atelier · Kuala Lumpur · Singapore</span>
      </footer>

      {/* sticky bar — seam on its top edge */}
      <div className="sticky bottom-0 z-20">
        <Seam top="transparent" bottom={ESPRESSO} />
        <div className="flex items-center justify-between gap-4 px-5 py-3 sm:px-8" style={{ background: ESPRESSO }}>
          <span className={`${monoClass} hidden text-[0.6rem] uppercase tracking-[0.2em] sm:block`} style={{ color: BONE }}>{c.name} · Made to order</span>
          <a href={colourHref} target="_blank" rel="noopener noreferrer" className={`${monoClass} inline-flex min-h-[44px] w-full items-center justify-center rounded-sm px-6 text-[0.7rem] uppercase tracking-[0.16em] sm:w-auto`} style={{ background: OXBLOOD, color: SILK }}>
            Get my quote on WhatsApp →
          </a>
        </div>
      </div>
    </div>
  );
}
