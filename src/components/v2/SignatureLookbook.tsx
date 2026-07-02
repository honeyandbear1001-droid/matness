"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { BG2, SURFACE, TEXT, SUB, BRASS, DATUM, LINE, COLOURS } from "@/components/v2/theme";
import { useSwatch } from "@/components/v2/SwatchProvider";
import { WHATSAPP_NUMBER, lookbook, brands } from "@/lib/site";

const DISCLAIMER =
  "Marque names and logos are the property of their respective manufacturers and are shown for fitment reference only. MATNESS is an independent atelier and is not affiliated with, endorsed by, or sponsored by any vehicle manufacturer.";

const slug = (b: string) => b.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const SIG = lookbook.signature;

export default function SignatureLookbook() {
  const { colour, setIndex } = useSwatch();
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);
  const [reduced, setReduced] = useState(false);
  const drag = useRef<{ x: number; on: boolean }>({ x: 0, on: false });

  useEffect(() => {
    setReduced(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  }, []);

  // Activate a card — and recolour the whole page if its leather matches a swatch.
  const go = (i: number) => {
    const n = (i + SIG.length) % SIG.length;
    setActive(n);
    const ci = COLOURS.findIndex((c) => c.name.toLowerCase() === SIG[n].colour.toLowerCase());
    if (ci >= 0) setIndex(ci);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") go(active + 1);
    if (e.key === "ArrowLeft") go(active - 1);
  };

  const a = SIG[active];
  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hi MATNESS! I'd love a bespoke ${colour.name} set fitted to my car. My vehicle is: `)}`;
  const hairline = `${colour.hex}33`;

  return (
    <section id="lookbook" className="overflow-hidden px-5 py-20 sm:px-8 sm:py-28" style={{ background: "rgba(27,20,14,0.58)", backdropFilter: "blur(2px)", color: TEXT }}>
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="text-center">
          <p className="text-[0.7rem] uppercase tracking-[0.3em]" style={{ fontFamily: "var(--v2-mono)", color: BRASS }}>{lookbook.eyebrow}</p>
          <h2 className="mx-auto mt-4 max-w-3xl leading-[1.03]" style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(2.2rem, 6vw, 3.6rem)" }}>{lookbook.title}</h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: SUB }}>{lookbook.sub}</p>
        </div>

        {/* 3D coverflow carousel */}
        <div
          className="relative mt-14 select-none"
          style={{ perspective: 1700 }}
          tabIndex={0}
          role="group"
          aria-roledescription="carousel"
          aria-label="Signature Series — fitted cars"
          onKeyDown={onKey}
          onPointerDown={(e) => { drag.current = { x: e.clientX, on: true }; }}
          onPointerUp={(e) => {
            if (!drag.current.on) return;
            const dx = e.clientX - drag.current.x;
            drag.current.on = false;
            if (dx < -40) go(active + 1); else if (dx > 40) go(active - 1);
          }}
        >
          <div className="relative h-[64vw] max-h-[420px] sm:h-[46vw] lg:h-[34vw] lg:max-h-[520px]" style={{ transformStyle: "preserve-3d" }}>
            {SIG.map((s, i) => {
              let off = i - active;
              if (off > SIG.length / 2) off -= SIG.length;
              if (off < -SIG.length / 2) off += SIG.length;
              const abs = Math.abs(off);
              const hidden = abs > 2;
              const transform = reduced
                ? `translate(-50%,-50%) translateX(${off * 104}%)`
                : `translate(-50%,-50%) translateX(${off * 58}%) translateZ(${-abs * 230}px) rotateY(${off * -38}deg) scale(${1 - abs * 0.14})`;
              return (
                <button
                  key={s.image}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`${s.car} — ${s.colour}`}
                  aria-current={i === active}
                  className="absolute left-1/2 top-1/2 w-[80%] overflow-hidden rounded-[1.25rem] sm:w-[60%] lg:w-[46%]"
                  style={{
                    transform,
                    zIndex: 100 - abs,
                    opacity: hidden ? 0 : abs === 0 ? 1 : abs === 1 ? 0.62 : 0.3,
                    pointerEvents: hidden ? "none" : "auto",
                    transition: "transform .6s cubic-bezier(.22,1,.36,1), opacity .6s",
                    outline: i === active ? `1px solid ${colour.hex}` : `1px solid ${LINE}`,
                    boxShadow: i === active ? `0 50px 110px -45px #000` : "0 30px 70px -50px #000",
                  }}
                >
                  <span className="relative block aspect-[7/5] w-full">
                    <Image src={s.image} alt={`MATNESS leather mats fitted to ${s.car} in ${s.colour}`} fill sizes="(min-width:1024px) 46vw, 80vw" className="object-cover" />
                    <span className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(to top, rgba(20,16,9,.6), transparent 50%)" }} />
                  </span>
                </button>
              );
            })}
          </div>

          {/* arrows */}
          <button type="button" onClick={() => go(active - 1)} aria-label="Previous" className="absolute left-1 top-1/2 z-[120] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full sm:left-3" style={{ background: "rgba(20,16,9,.7)", border: `1px solid ${LINE}`, color: TEXT, backdropFilter: "blur(6px)" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <button type="button" onClick={() => go(active + 1)} aria-label="Next" className="absolute right-1 top-1/2 z-[120] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full sm:right-3" style={{ background: "rgba(20,16,9,.7)", border: `1px solid ${LINE}`, color: TEXT, backdropFilter: "blur(6px)" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        </div>

        {/* active caption + dots */}
        <div className="mt-7 flex flex-col items-center gap-3">
          <p className="flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.22em]" style={{ fontFamily: "var(--v2-mono)", color: SUB }}>
            <span className="h-px w-6" style={{ background: DATUM }} aria-hidden="true" />
            As fitted to <span style={{ color: TEXT }}>{a.car}</span> · {a.colour}
          </p>
          <div className="flex gap-2">
            {SIG.map((s, i) => (
              <button key={s.image} type="button" onClick={() => go(i)} aria-label={`Go to ${s.car}`} className="h-2 rounded-full transition-all" style={{ width: i === active ? 22 : 8, background: i === active ? colour.hex : "rgba(255,255,255,.25)" }} />
            ))}
          </div>
        </div>

        {/* Closing band — marque wall */}
        <div className="mt-20 sm:mt-24">
          <div className="flex items-center gap-4">
            <span className="h-px flex-1" style={{ background: LINE }} aria-hidden="true" />
            <p className="text-[0.74rem] uppercase tracking-[0.26em]" style={{ fontFamily: "var(--v2-mono)", color: TEXT }}>Fitted to <span style={{ color: BRASS }}>30+ marques</span></p>
            <span className="h-px flex-1" style={{ background: LINE }} aria-hidden="true" />
          </div>
          {/* Real logos in their own colours on clean warm tiles — a flat white
              filter turned solid logos (BMW, Ferrari…) into unrecognisable blobs. */}
          <ul className="mt-8 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
            {brands.map((b) => {
              const on = hovered === b;
              return (
                <li
                  key={b}
                  onMouseEnter={() => setHovered(b)}
                  onMouseLeave={() => setHovered(null)}
                  className="flex min-h-[80px] items-center justify-center rounded-xl p-4 transition-transform duration-300"
                  style={{
                    background: "#F3EEE4",
                    boxShadow: on ? "0 14px 34px -16px rgba(0,0,0,.65)" : "0 6px 16px -12px rgba(0,0,0,.5)",
                    transform: on ? "translateY(-2px)" : "none",
                    outline: on ? `1px solid ${BRASS}` : "1px solid transparent",
                  }}
                >
                  <span className="sr-only">{b} — fitment available</span>
                  <span className="relative block h-8 w-full sm:h-9">
                    <Image
                      src={`/brand-logos/${slug(b)}.png`}
                      alt={b}
                      fill
                      sizes="(min-width:1024px) 150px, 30vw"
                      className="object-contain"
                      style={{ opacity: on ? 1 : 0.9, transition: "opacity .3s ease" }}
                    />
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <p className="max-w-2xl text-[0.66rem] leading-relaxed tracking-[0.04em]" style={{ fontFamily: "var(--v2-mono)", color: SUB }}>{DISCLAIMER}</p>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] shrink-0 items-center self-start whitespace-nowrap rounded-full text-[0.72rem] uppercase tracking-[0.16em] sm:self-end" style={{ fontFamily: "var(--v2-mono)", color: BRASS }}>
              Don&apos;t see your marque? Ask the atelier →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
