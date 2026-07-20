"use client";

import Image from "next/image";
import { useState } from "react";
import { WHATSAPP_NUMBER } from "@/lib/site";

/* ============================================================================
 *  MAISON SWATCH — live design-direction preview (non-destructive, /preview)
 *  Warm parchment ground · leather colourways as the brand · gold demoted to a
 *  single embossed hallmark · the swatch-deck is the signature + the funnel.
 * ========================================================================== */

const PAPER = "#ECE3D2";
const INK = "#1B1410";
const BRASS = "#A17C3C";

type Colour = { name: string; code: string; hex: string; image: string; dark: boolean };

const COLOURS: Colour[] = [
  { name: "Magma Red", code: "MG-02", hex: "#A41E2C", image: "/product/magma-red.jpg", dark: true },
  { name: "Bordeaux", code: "BX-04", hex: "#5A2230", image: "/product/bordeaux.jpg", dark: true },
  { name: "Ruby Red", code: "RB-01", hex: "#7A1020", image: "/product/bordeaux-alt.jpg", dark: true },
  { name: "Canyon Tan", code: "CT-05", hex: "#B0703A", image: "/product/canyon-tan.jpg", dark: false },
  { name: "Mocca Brown", code: "MC-06", hex: "#36231C", image: "/product/mocca-brown.jpg", dark: true },
  { name: "Silk Beige", code: "SB-07", hex: "#D9C7A8", image: "/product/silk-beige.jpg", dark: false },
  { name: "Classic Black", code: "CB-08", hex: "#1E1611", image: "/product/classic-black.jpg", dark: true },
];

function Hallmark({ mono }: { mono: string }) {
  // Placeholder for the real embossed brass MATNESS badge asset.
  return (
    <span
      className={`${mono} inline-flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full text-center`}
      style={{
        color: BRASS,
        border: `1.5px solid ${BRASS}`,
        boxShadow: `inset 0 1px 2px rgba(255,255,255,.35), inset 0 -2px 4px rgba(0,0,0,.25), 0 2px 6px rgba(0,0,0,.12)`,
        background: "linear-gradient(160deg, #C8A862, #8A6B30)",
        backgroundClip: "padding-box",
      }}
      aria-label="MATNESS hallmark"
    >
      <span className="text-[0.5rem] font-medium uppercase tracking-[0.15em] text-[#2a2012]">Matness</span>
      <span className="mt-0.5 text-[0.4rem] uppercase tracking-[0.2em] text-[#2a2012]/70">Est · KL</span>
    </span>
  );
}

export default function MaisonSwatchPreview({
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

  const waMsg = `Hi MATNESS! I'd like to order custom leather mats in ${c.name} (${c.code}). My vehicle is: `;
  const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waMsg)}`;

  return (
    <div className={`${bodyClass} min-h-screen`} style={{ background: PAPER, color: INK }}>
      {/* preview banner */}
      <div className={`${monoClass} flex items-center justify-between px-5 py-2 text-[0.65rem] uppercase tracking-[0.2em]`} style={{ background: INK, color: PAPER }}>
        <span>Design Preview · Maison Swatch</span>
        <a href="/" className="underline underline-offset-2 opacity-80 hover:opacity-100">← back to current site</a>
      </div>

      {/* top bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <span className={`${displayClass} text-2xl tracking-tight`} style={{ color: INK }}>MATNESS</span>
        <nav className={`${monoClass} hidden gap-7 text-[0.7rem] uppercase tracking-[0.18em] sm:flex`} style={{ color: `${INK}cc` }}>
          <span>Colourways</span><span>The Build</span><span>Atelier</span><span>FAQ</span>
        </nav>
        <a href={waHref} target="_blank" rel="noopener noreferrer" className={`${monoClass} rounded-full px-4 py-2 text-[0.7rem] uppercase tracking-[0.15em]`} style={{ background: INK, color: PAPER }}>
          Order
        </a>
      </header>

      {/* HERO */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:pt-10">
        {/* copy + swatch deck */}
        <div>
          <p className={`${monoClass} text-[0.7rem] uppercase tracking-[0.3em]`} style={{ color: BRASS }}>
            Bespoke · Laser-Measured · KL / SG
          </p>
          <h1 className={`${displayClass} mt-5 text-[3.2rem] leading-[0.98] tracking-[-0.01em] sm:text-[4.4rem] lg:text-[5rem]`}>
            Luxurious
            <br />
            <span className="italic" style={{ color: c.hex, transition: "color .5s" }}>Inside&nbsp;Out.</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed sm:text-lg" style={{ color: `${INK}b3` }}>
            Dual-layer leather mats, cut to your exact make, model and year — then
            hand-stitched to order. Choose your leather.
          </p>

          {/* swatch deck — the signature */}
          <div className="mt-9">
            <div className="flex items-center justify-between">
              <span className={`${monoClass} text-[0.7rem] uppercase tracking-[0.2em]`} style={{ color: `${INK}99` }}>
                {String(sel + 1).padStart(2, "0")} / {String(COLOURS.length).padStart(2, "0")}
              </span>
              <span className={`${monoClass} text-[0.7rem] uppercase tracking-[0.2em]`} style={{ color: `${INK}99` }}>
                {c.name} · {c.code}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {COLOURS.map((col, i) => (
                <button
                  key={col.code}
                  type="button"
                  onClick={() => setSel(i)}
                  aria-label={col.name}
                  aria-pressed={i === sel}
                  className="h-11 w-11 rounded-full transition-transform"
                  style={{
                    background: col.hex,
                    boxShadow:
                      i === sel
                        ? `0 0 0 2px ${PAPER}, 0 0 0 4px ${INK}, inset 0 2px 4px rgba(255,255,255,.18)`
                        : `inset 0 2px 4px rgba(255,255,255,.18), inset 0 -2px 4px rgba(0,0,0,.25)`,
                    transform: i === sel ? "scale(1.08)" : "scale(1)",
                  }}
                />
              ))}
            </div>
          </div>

          {/* colour-synced CTA + hallmark */}
          <div className="mt-9 flex items-center gap-4">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`${monoClass} inline-flex items-center gap-2 rounded-full px-7 py-4 text-[0.8rem] uppercase tracking-[0.15em] transition-colors`}
              style={{ background: c.hex, color: c.dark ? PAPER : INK }}
            >
              Order in {c.name} →
            </a>
            <Hallmark mono={monoClass} />
          </div>
        </div>

        {/* immersive desire shot — cross-fades on swatch select */}
        <div className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] lg:aspect-[5/6]" style={{ boxShadow: "0 40px 90px -45px rgba(40,25,15,.5)" }}>
          {COLOURS.map((col, i) => (
            <Image
              key={col.code}
              src={col.image}
              alt={`MATNESS mats in ${col.name}`}
              fill
              priority={i === 0}
              sizes="(min-width:1024px) 48vw, 100vw"
              className="object-cover transition-opacity duration-700"
              style={{ opacity: i === sel ? 1 : 0 }}
            />
          ))}
          <div className="absolute inset-0" style={{ background: `linear-gradient(160deg, transparent 55%, ${c.hex}55)`, transition: "background .5s" }} />
        </div>
      </section>

      {/* COLOURWAY FLOOD — "one hot panel at a time" */}
      <section className="relative overflow-hidden px-5 py-20 sm:px-8 sm:py-28" style={{ background: c.hex, transition: "background .6s" }}>
        <div className="absolute inset-0 opacity-25 mix-blend-multiply">
          <Image src={c.image} alt="" fill sizes="100vw" className="object-cover" />
        </div>
        <div className="relative mx-auto max-w-6xl">
          <p className={`${monoClass} text-[0.7rem] uppercase tracking-[0.3em]`} style={{ color: c.dark ? "#ffffffaa" : "#1b1410aa" }}>
            Colourway {c.code}
          </p>
          <h2 className={`${displayClass} mt-3 text-[2.6rem] leading-[1] sm:text-6xl`} style={{ color: c.dark ? PAPER : INK }}>
            {c.name}
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed" style={{ color: c.dark ? "#ffffffcc" : "#1b1410cc" }}>
            Full-grain leather over a plush coil base. Tap any swatch above — the
            whole world changes with it.
          </p>
        </div>
      </section>

      {/* DUAL-LAYER REVEAL — tagline as interaction */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className={`${monoClass} text-[0.7rem] uppercase tracking-[0.3em]`} style={{ color: BRASS }}>The Dual Layer</p>
            <h2 className={`${displayClass} mt-3 text-[2.4rem] leading-[1.02] sm:text-5xl`}>
              Two layers.<br /><span className="italic">One obsession.</span>
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed" style={{ color: `${INK}b3` }}>
              A hand-stitched leather surface over a sculpted coil base — depth and
              quiet you feel the moment you step in. Tap the mat to look underneath.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLifted((v) => !v)}
            className="relative aspect-[4/3] overflow-hidden rounded-2xl text-left"
            style={{ boxShadow: "0 30px 70px -40px rgba(40,25,15,.5)" }}
            aria-label="Reveal the layers"
          >
            <Image src="/cabin/cabin-06.jpg" alt="Coil base layer" fill sizes="(min-width:1024px) 48vw, 100vw" className="object-cover" />
            <Image
              src={c.image}
              alt={`${c.name} leather top layer`}
              fill
              sizes="(min-width:1024px) 48vw, 100vw"
              className="object-cover transition-transform duration-500 ease-out"
              style={{ transform: lifted ? "translateY(-26%) rotate(-1.5deg)" : "none", transformOrigin: "bottom" }}
            />
            <span className={`${monoClass} absolute bottom-3 right-3 rounded-full px-3 py-1 text-[0.6rem] uppercase tracking-[0.2em]`} style={{ background: INK, color: PAPER }}>
              {lifted ? "Top layer" : "Tap to lift"}
            </span>
          </button>
        </div>
      </section>

      {/* sticky colour-synced CTA */}
      <div className="sticky bottom-0 z-10 border-t px-5 py-3 sm:px-8" style={{ background: PAPER, borderColor: `${INK}1a` }}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <span className={`${monoClass} hidden text-[0.7rem] uppercase tracking-[0.2em] sm:block`} style={{ color: `${INK}99` }}>
            {c.name} · {c.code} · Made to order
          </span>
          <a href={waHref} target="_blank" rel="noopener noreferrer" className={`${monoClass} w-full rounded-full px-6 py-3 text-center text-[0.8rem] uppercase tracking-[0.15em] transition-colors sm:w-auto`} style={{ background: c.hex, color: c.dark ? PAPER : INK }}>
            Order in {c.name} on WhatsApp →
          </a>
        </div>
      </div>
    </div>
  );
}
