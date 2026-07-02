"use client";

import Image from "next/image";
import { WHATSAPP_NUMBER } from "@/lib/site";
import { TEXT, SUB, BRASS, COLOURS, ONDARK, ONLIGHT } from "./theme";
import { useSwatch, SwatchRail } from "./SwatchProvider";

export default function V2Hero() {
  const { colour } = useSwatch();
  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hi MATNESS! I'd like a bespoke set in ${colour.name}. My vehicle is: `)}`;

  return (
    <section id="top" className="relative overflow-hidden" style={{ color: TEXT }}>
      {/* Legibility scrim over the site-wide scrubbing film backdrop (no separate
          video — the fixed CinematicBackdrop film shows through and scrubs with scroll). */}
      <div className="absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(20,16,9,0.9), rgba(20,16,9,0.45) 55%, rgba(20,16,9,0.12))" }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(20,16,9,0.4), transparent 30%, rgba(20,16,9,0.8))" }} />
      </div>

      <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 gap-6 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-x-14 lg:gap-y-7 lg:pb-28 lg:pt-24">
        {/* A — headline (top on mobile, top-left on desktop) */}
        <div className="order-1 lg:col-start-1 lg:row-start-1">
          <p className="text-[0.66rem] uppercase tracking-[0.28em] sm:text-[0.7rem] sm:tracking-[0.3em]" style={{ fontFamily: "var(--v2-mono)", color: BRASS }}>
            Bespoke · Laser-Measured · Delivered Worldwide
          </p>
          <h1 className="mt-4 text-[2.7rem] leading-[0.98] tracking-[-0.01em] sm:mt-5 sm:text-[4.1rem] lg:text-[4.8rem]" style={{ fontFamily: "var(--v2-display)", color: TEXT }}>
            Leather mats, cut to your exact&nbsp;car.
          </h1>
        </div>

        {/* B — reactive desire shot: high on mobile, right column on desktop */}
        <div className="relative order-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] lg:aspect-[5/6]" style={{ boxShadow: "0 50px 110px -40px rgba(0,0,0,.8)" }}>
            {COLOURS.map((col) => (
              <Image key={col.code} src={col.image} alt={`MATNESS mats in ${col.name}`} fill priority={col.code === COLOURS[0].code} sizes="(min-width:1024px) 48vw, 100vw" className="object-cover transition-opacity duration-700" style={{ opacity: col.code === colour.code ? 1 : 0 }} />
            ))}
            <span className="absolute left-3 top-3 px-2 py-1 text-[0.56rem] uppercase tracking-[0.18em]" style={{ fontFamily: "var(--v2-mono)", background: "rgba(20,16,9,0.82)", color: TEXT, border: "1px solid rgba(255,255,255,0.18)" }}>
              {colour.name} · {colour.code}
            </span>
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
              Hand-made by the atelier of
              <br /><span style={{ color: TEXT, fontWeight: 600 }}>Jessie Kang</span>, founder
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
