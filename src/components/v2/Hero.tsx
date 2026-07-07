"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { WHATSAPP_NUMBER } from "@/lib/site";
import { TEXT, SUB, BRASS, COLOURS, ONDARK, ONLIGHT } from "./theme";
import { useSwatch, SwatchRail } from "./SwatchProvider";

export default function V2Hero() {
  const { colour } = useSwatch();
  const [angle, setAngle] = useState(0);
  // switching colours starts back on the first angle, same as the legacy configurator
  useEffect(() => setAngle(0), [colour.code]);
  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hi MATNESS! I'd like a bespoke set in ${colour.name}. My vehicle is: `)}`;

  return (
    <section className="relative overflow-hidden" style={{ color: TEXT }}>
      {/* Legibility scrim over the site-wide scrubbing film backdrop (no separate
          video — the fixed CinematicBackdrop film shows through and scrubs with scroll). */}
      <div className="absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(20,16,9,0.9), rgba(20,16,9,0.45) 55%, rgba(20,16,9,0.12))" }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(20,16,9,0.4), transparent 30%, rgba(20,16,9,0.8))" }} />
      </div>

      <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 gap-6 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-x-14 lg:gap-y-7 lg:pb-28 lg:pt-24">
        {/* A — headline (top on mobile, top-left on desktop) */}
        <div className="order-1 lg:col-start-1 lg:row-start-1">
          <h1 className="text-[2.7rem] leading-[0.98] tracking-[-0.01em] sm:text-[4.1rem] lg:text-[4.8rem]" style={{ fontFamily: "var(--v2-display)", color: TEXT }}>
            Bespoke Leather Mats. Crafted for Drivers Who Expect More.
          </h1>
        </div>

        {/* B — reactive desire shot: high on mobile, right column on desktop */}
        <div className="relative order-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] lg:aspect-[5/6]" style={{ boxShadow: "0 50px 110px -40px rgba(0,0,0,.8)" }}>
            {COLOURS.map((col) => (
              <Image key={`${col.code}-1`} src={col.image} alt={`MATNESS mats in ${col.name} — angle 1`} fill sizes="(min-width:1024px) 48vw, 100vw" className="object-cover transition-opacity duration-700" style={{ opacity: col.code === colour.code && angle === 0 ? 1 : 0 }} />
            ))}
            {COLOURS.map((col) => (
              <Image key={`${col.code}-2`} src={col.image2} alt={`MATNESS mats in ${col.name} — angle 2`} fill sizes="(min-width:1024px) 48vw, 100vw" className="object-cover transition-opacity duration-700" style={{ opacity: col.code === colour.code && angle === 1 ? 1 : 0 }} />
            ))}

            {/* legibility scrim for the caption */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5" style={{ background: "linear-gradient(to top, rgba(20,16,9,0.85), transparent)" }} aria-hidden="true" />

            <div className="absolute bottom-4 left-4 sm:bottom-5 sm:left-5">
              <p className="text-[0.6rem] uppercase tracking-[0.24em]" style={{ fontFamily: "var(--v2-mono)", color: BRASS }}>Selected Colour</p>
              <p className="mt-1 text-xl sm:text-2xl" style={{ fontFamily: "var(--v2-display)", color: TEXT }}>{colour.name}</p>
            </div>

            <div className="absolute bottom-4 right-4 flex gap-1.5 sm:bottom-5 sm:right-5" role="group" aria-label="Photo angle">
              {[0, 1].map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setAngle(i)}
                  aria-label={`Show angle ${i + 1}`}
                  aria-current={angle === i}
                  className="flex h-7 w-7 items-center justify-center rounded text-[0.72rem]"
                  style={{ fontFamily: "var(--v2-mono)", background: angle === i ? BRASS : "rgba(20,16,9,0.7)", color: angle === i ? "#1B1410" : TEXT, border: "1px solid rgba(255,255,255,0.18)" }}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* C — swatches, copy, actions, trust (below the shot on mobile, lower-left on desktop) */}
        <div className="order-3 lg:col-start-1 lg:row-start-2">
          <SwatchRail />
          <p className="mt-6 max-w-md text-base leading-relaxed sm:text-lg" style={{ color: "rgba(239,231,216,0.82)" }}>
            You spent a fortune on the car — then dressed the floor with a universal
            mat. MATNESS is the bespoke dual-layer upgrade: laser-measured to your
            exact car and hand-stitched to order.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <a href="#configurator" className="inline-flex min-h-[54px] items-center justify-center rounded-full px-8 text-[0.8rem] uppercase tracking-[0.15em]" style={{ fontFamily: "var(--v2-mono)", background: colour.hex, color: colour.dark ? ONDARK : ONLIGHT, transition: "background .4s", boxShadow: `0 16px 38px -20px ${colour.hex}` }}>
              Build yours &amp; see the price →
            </a>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[54px] items-center justify-center rounded-full px-7 text-[0.8rem] uppercase tracking-[0.15em]" style={{ fontFamily: "var(--v2-mono)", border: `1.5px solid ${TEXT}`, color: TEXT }}>
              Free quote on WhatsApp
            </a>
          </div>
          <p className="mt-4 text-[0.7rem] uppercase tracking-[0.18em]" style={{ fontFamily: "var(--v2-mono)", color: SUB }}>
            Free quote · No deposit · Made to order in 5–7 days
          </p>

          <div className="mt-8 flex items-center gap-3">
            <span className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-full" style={{ border: `1px solid ${BRASS}66` }}>
              <Image src="/founder/founder-portrait.jpg" alt="Jessie Kang, founder of MATNESS" fill sizes="44px" className="object-cover object-top" />
            </span>
            <p className="text-sm leading-tight" style={{ color: SUB }}>
              Curated by <span style={{ color: TEXT, fontWeight: 600 }}>Jessie Kang</span>, Founder
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
