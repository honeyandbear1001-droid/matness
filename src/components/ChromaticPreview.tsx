"use client";

import Image from "next/image";
import { useState } from "react";
import { WHATSAPP_NUMBER } from "@/lib/site";

/* CHROMATIC COUTURE — "Fan-Deck". The colourway IS the brand. */

const SNOW = "#F6F1E8";
const INK = "#16110E";
const GOLD = "#C6A050";
const MOCCA = "#36231C";

type Colourway = {
  name: string;
  hex: string;
  image: string;
  code: string;
  tone: string;
  light?: boolean;
};

const COLOURWAYS: Colourway[] = [
  { name: "Magma Red", hex: "#A41E2C", image: "/product/magma-red.jpg", code: "N°01 · MGM", tone: "Confident signature scarlet" },
  { name: "Bordeaux", hex: "#5A2230", image: "/product/bordeaux.jpg", code: "N°02 · BDX", tone: "Wine-dark, full of occasion" },
  { name: "Ruby Red", hex: "#7A1020", image: "/product/bordeaux-alt.jpg", code: "N°03 · RBY", tone: "Jewel-deep, quietly dramatic" },
  { name: "Canyon Tan", hex: "#B0703A", image: "/product/canyon-tan.jpg", code: "N°04 · CNY", tone: "Warm cognac, copper undertone" },
  { name: "Mocca Brown", hex: "#36231C", image: "/product/mocca-brown.jpg", code: "N°05 · MCA", tone: "Rich espresso sophistication" },
  { name: "Silk Beige", hex: "#D9C7A8", image: "/product/silk-beige.jpg", code: "N°06 · SLK", tone: "The lightest luxury, soft & warm", light: true },
  { name: "Classic Black", hex: "#1E1611", image: "/product/classic-black.jpg", code: "N°07 · BLK", tone: "Timeless, the quiet upgrade" },
];

export default function ChromaticPreview({
  displayClass,
  bodyClass,
  monoClass,
}: {
  displayClass: string;
  bodyClass: string;
  monoClass: string;
}) {
  const [selected, setSelected] = useState(0);
  const active = COLOURWAYS[selected];
  const ink = active.light ? INK : SNOW;
  const accent = active.light ? "#7A5A1E" : GOLD;
  const ctaBg = active.light ? INK : SNOW;

  const msg = `Hi MATNESS! I'd love to order bespoke dual-layer leather mats in ${active.name} (${active.hex}). My vehicle is: `;
  const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

  /* crossfade stack of the 7 footwell photos — used in hero + spotlight */
  const Crossfade = ({ multiply }: { multiply?: boolean }) =>
    COLOURWAYS.map((c, i) => (
      <Image
        key={c.image}
        src={c.image}
        alt={i === selected ? `MATNESS leather footwell in ${c.name}` : ""}
        fill
        sizes="(min-width:768px) 50vw, 100vw"
        className={`object-cover transition-opacity duration-700 ${
          i === selected ? "opacity-100" : "opacity-0"
        }`}
        style={multiply ? { mixBlendMode: "multiply" } : undefined}
        priority={i === 0}
      />
    ));

  return (
    <div className={`${bodyClass} min-h-screen w-full pb-16 md:pb-0`} style={{ backgroundColor: INK, color: SNOW }}>
      {/* preview banner */}
      <div
        className={`${monoClass} flex items-center justify-between gap-3 px-4 py-2 text-[11px] uppercase tracking-[0.18em]`}
        style={{ backgroundColor: INK, color: SNOW, borderBottom: `1px solid ${GOLD}` }}
      >
        <span style={{ color: GOLD }}>Chromatic Couture — Fan-Deck</span>
        <a href="/previews" className="underline underline-offset-4" style={{ color: SNOW }}>
          ← all previews
        </a>
      </div>

      {/* ===== FAN INDEX RAIL — desktop (fixed right edge) ===== */}
      <div className="fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-1.5 md:flex">
        {COLOURWAYS.map((c, i) => (
          <button
            key={c.name}
            onClick={() => setSelected(i)}
            aria-label={`Flood in ${c.name}`}
            aria-pressed={i === selected}
            className="group flex h-11 w-12 items-center justify-end"
          >
            <span
              className="h-full rounded-l-sm transition-all duration-300"
              style={{
                backgroundColor: c.hex,
                width: i === selected ? "48px" : "26px",
                outline: i === selected ? `2px solid ${GOLD}` : "1px solid rgba(246,241,232,0.25)",
                outlineOffset: i === selected ? "2px" : "0px",
              }}
            />
          </button>
        ))}
      </div>

      {/* ===== HERO — full flood of active colour ===== */}
      <section
        className="relative overflow-hidden transition-colors duration-700"
        style={{ backgroundColor: active.hex, color: ink }}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-14 md:grid-cols-2 md:gap-10 md:px-10 md:py-24 md:pr-20">
          <div>
            <p className={`${monoClass} text-[11px] uppercase tracking-[0.3em]`} style={{ color: accent }}>
              Bespoke Dual-Layer Leather · KL / SG
            </p>
            <h1 className={`${displayClass} mt-4 leading-[0.82] tracking-tight`} style={{ color: ink }}>
              <span className="block text-[20vw] font-semibold md:text-[10rem]">MAT</span>
              <span className="block text-[20vw] font-semibold md:text-[10rem]" style={{ color: accent }}>
                NESS
              </span>
            </h1>
            <p className={`${displayClass} mt-5 text-2xl italic md:text-4xl`} style={{ color: ink }}>
              Luxurious Inside Out
            </p>
            <p className="mt-5 max-w-md text-sm leading-relaxed md:text-base" style={{ color: ink, opacity: 0.85 }}>
              Pick a leather. Watch the whole world change. Seven saturated, full-grain
              colourways — laser-measured to your car, hand-stitched to order.
            </p>

            {/* oversized recoloured CTA */}
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`${displayClass} mt-8 inline-flex min-h-[56px] items-baseline gap-3 rounded-full px-7 py-4 transition-colors duration-500`}
              style={{ backgroundColor: ctaBg }}
            >
              <span className={`${monoClass} text-[11px] uppercase tracking-[0.25em]`} style={{ color: accent }}>
                Order in
              </span>
              <span className="text-2xl font-semibold leading-none md:text-3xl" style={{ color: active.hex }}>
                {active.name}
              </span>
            </a>
            <p className={`${monoClass} mt-3 text-[11px] uppercase tracking-[0.2em]`} style={{ color: ink, opacity: 0.7 }}>
              {active.code} · sole order channel: WhatsApp
            </p>
          </div>

          {/* crossfading hero photo, tinted toward the active leather */}
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm" style={{ outline: `1px solid ${accent}` }}>
            <Crossfade />
            <div
              className="absolute inset-0"
              style={{ backgroundColor: active.hex, mixBlendMode: "color", opacity: 0.4 }}
              aria-hidden
            />
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <p className={`${monoClass} text-[11px] uppercase tracking-[0.25em]`} style={{ color: SNOW }}>
                {active.tone}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== THE FAN DECK — Carbon Ink world, 7 colour blocks ===== */}
      <section className="px-4 py-14 md:px-10 md:py-20" style={{ backgroundColor: INK, color: SNOW }}>
        <div className="mx-auto max-w-7xl">
          <p className={`${monoClass} text-[11px] uppercase tracking-[0.3em]`} style={{ color: GOLD }}>
            The Swatch Fan Index
          </p>
          <h2 className={`${displayClass} mt-3 text-5xl font-semibold leading-[0.9] md:text-7xl`}>
            Tap a tab. Flood the brand.
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {COLOURWAYS.map((c, i) => (
              <button
                key={c.name}
                onClick={() => setSelected(i)}
                aria-pressed={i === selected}
                className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-sm p-3 text-left transition-transform duration-300 hover:-translate-y-1"
                style={{
                  backgroundColor: c.hex,
                  color: c.light ? INK : SNOW,
                  outline: i === selected ? `2px solid ${GOLD}` : "1px solid rgba(246,241,232,0.15)",
                  outlineOffset: i === selected ? "3px" : "0px",
                }}
              >
                <span className={`${monoClass} text-[10px] uppercase tracking-[0.2em]`} style={{ opacity: 0.8 }}>
                  {c.code}
                </span>
                <span className={`${displayClass} text-lg font-semibold leading-tight md:text-xl`}>{c.name}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ===== ACTIVE LEATHER SPOTLIGHT — flood + grain multiply texture ===== */}
      <section
        className="relative overflow-hidden transition-colors duration-700"
        style={{ backgroundColor: active.hex, color: ink }}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-14 md:grid-cols-5 md:gap-10 md:px-10 md:py-24 md:pr-20">
          <div className="md:col-span-2">
            <p className={`${monoClass} text-[11px] uppercase tracking-[0.3em]`} style={{ color: accent }}>
              Now showing · {active.code}
            </p>
            <h2 className={`${displayClass} mt-3 text-6xl font-semibold leading-[0.85] md:text-8xl`} style={{ color: ink }}>
              {active.name}
            </h2>
            <p className="mt-5 max-w-sm text-sm leading-relaxed md:text-base" style={{ color: ink, opacity: 0.85 }}>
              {active.tone}. Full-grain leather over a sculpted dual-layer base — depth and
              quiet you feel the moment the door opens.
            </p>
            <dl className="mt-7 grid grid-cols-2 gap-y-4">
              {[
                ["Hex", active.hex],
                ["Fit", "Laser-measured"],
                ["Build", "5-layer dual"],
                ["Lead time", "5–7 days"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className={`${monoClass} text-[10px] uppercase tracking-[0.2em]`} style={{ color: ink, opacity: 0.6 }}>
                    {k}
                  </dt>
                  <dd className={`${monoClass} text-sm`} style={{ color: ink }}>
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* grain-textured leather flood: product image as multiply overlay */}
          <div
            className="relative aspect-[16/11] w-full overflow-hidden rounded-sm md:col-span-3"
            style={{ backgroundColor: active.hex, outline: `1px solid ${accent}` }}
          >
            <Crossfade multiply />
          </div>
        </div>
      </section>

      {/* ===== FOUNDER — Mocca Brown world ===== */}
      <section className="px-4 py-14 md:px-10 md:py-20" style={{ backgroundColor: MOCCA, color: SNOW }}>
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-12 md:pr-20">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm" style={{ outline: `1px solid ${GOLD}` }}>
            <Image
              src="/founder/founder-swatches-face.jpg"
              alt="Jessie Kang holding a fan of MATNESS leather colour swatches"
              fill
              sizes="(min-width:768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div>
            <p className={`${monoClass} text-[11px] uppercase tracking-[0.3em]`} style={{ color: GOLD }}>
              Meet the Founder
            </p>
            <h2 className={`${displayClass} mt-3 text-5xl font-semibold leading-[0.9] md:text-7xl`}>
              Jessie Kang
            </h2>
            <p className={`${displayClass} mt-5 text-2xl italic leading-snug md:text-3xl`} style={{ color: GOLD }}>
              “Luxury is found in the details. Every material, every stitch, every finish matters.”
            </p>
            <p className="mt-5 max-w-md text-sm leading-relaxed md:text-base" style={{ color: SNOW, opacity: 0.82 }}>
              She built MATNESS around a single fan of leathers — the same deck you just
              flicked through. The colourway you choose is the brand you carry every drive.
            </p>
          </div>
        </div>
      </section>

      {/* ===== FINAL CTA — recoloured flood ===== */}
      <section
        className="px-4 py-16 text-center transition-colors duration-700 md:px-10 md:py-24 md:pr-20"
        style={{ backgroundColor: active.hex, color: ink }}
      >
        <p className={`${monoClass} text-[11px] uppercase tracking-[0.3em]`} style={{ color: accent }}>
          One channel · WhatsApp
        </p>
        <h2 className={`${displayClass} mx-auto mt-4 max-w-4xl text-5xl font-semibold leading-[0.88] md:text-8xl`} style={{ color: ink }}>
          Order yours in {active.name}.
        </h2>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`${displayClass} mt-9 inline-flex min-h-[56px] items-baseline gap-3 rounded-full px-9 py-4`}
          style={{ backgroundColor: ctaBg }}
        >
          <span className={`${monoClass} text-[11px] uppercase tracking-[0.25em]`} style={{ color: accent }}>
            Order in
          </span>
          <span className="text-2xl font-semibold leading-none md:text-3xl" style={{ color: active.hex }}>
            {active.name}
          </span>
        </a>
        <p className={`${monoClass} mt-4 text-[11px] uppercase tracking-[0.2em]`} style={{ color: ink, opacity: 0.7 }}>
          Free quote · Guaranteed fit · Malaysia & Singapore
        </p>
      </section>

      {/* ===== FAN INDEX RAIL — mobile (fixed bottom) ===== */}
      <div className="fixed bottom-0 left-0 right-0 z-40 flex md:hidden" style={{ borderTop: `1px solid ${GOLD}` }}>
        {COLOURWAYS.map((c, i) => (
          <button
            key={c.name}
            onClick={() => setSelected(i)}
            aria-label={`Flood in ${c.name}`}
            aria-pressed={i === selected}
            className="h-12 flex-1"
            style={{
              backgroundColor: c.hex,
              outline: i === selected ? `2px solid ${GOLD}` : "none",
              outlineOffset: "-3px",
            }}
          />
        ))}
      </div>
    </div>
  );
}
