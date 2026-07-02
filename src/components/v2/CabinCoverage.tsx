"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { BG, SURFACE, TEXT, SUB, BRASS, DATUM, LINE, accentOnDark, COLOURS } from "@/components/v2/theme";
import { cabinCoverage, WHATSAPP_NUMBER } from "@/lib/site";
import { useSwatch } from "./SwatchProvider";

/* The four catalogue cabins map to a leather colourway — tapping one wears the
 * whole site in it (Maison-Swatch behaviour), so the gallery does conversion
 * work instead of just sitting there with cryptic "G-01" codes. */
const CABIN_COLOUR = [3, 5, 4, 0]; // Canyon Tan · Silk Beige · Mocca · Magma Red

/* Reduced-motion-safe in-view reveal. */
function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) { setReduced(true); setShown(true); return; }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => { for (const e of entries) if (e.isIntersecting) { setShown(true); io.disconnect(); } },
      { threshold: 0, rootMargin: "0px 0px -12% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return { ref, shown, reduced };
}

function revealStyle(r: { shown: boolean; reduced: boolean }, delay = 0) {
  if (r.reduced) return {};
  return {
    opacity: r.shown ? 1 : 0,
    transform: r.shown ? "translateY(0)" : "translateY(22px)",
    transition: `opacity .7s ease ${delay}ms, transform .8s cubic-bezier(.2,.7,.2,1) ${delay}ms`,
    willChange: "opacity, transform",
  };
}

export default function CabinCoverage() {
  const top = useReveal();
  const grid = useReveal();
  const { index, setIndex } = useSwatch();
  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Hi MATNESS! I want exact-fit, edge-to-edge mats for my cabin. My vehicle is: "
  )}`;
  const mono = { fontFamily: "var(--v2-mono)" };
  const serif = { fontFamily: "var(--v2-display)" };

  return (
    <section id="coverage" className="overflow-hidden" style={{ background: "rgba(20,16,9,0.55)", backdropFilter: "blur(2px)", color: TEXT }}>
      {/* header */}
      <div ref={top.ref} className="mx-auto max-w-6xl px-5 pt-20 sm:px-8 sm:pt-28" style={revealStyle(top)}>
        <p className="flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.3em]" style={{ ...mono, color: BRASS }}>
          <span className="h-1.5 w-1.5" style={{ background: DATUM }} />
          {cabinCoverage.eyebrow}
        </p>
        <h2 className="mt-4 leading-[1.02]" style={{ ...serif, fontSize: "clamp(2.4rem, 6vw, 4.4rem)" }}>
          {cabinCoverage.title}
        </h2>
        <p className="mt-5 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: SUB }}>
          {cabinCoverage.sub}
        </p>
      </div>

      {/* full-bleed cinematic overhead */}
      <figure className="relative mt-10 w-full sm:mt-14" style={revealStyle(top, 120)}>
        <div className="relative aspect-[4/5] w-full sm:aspect-[16/10] lg:aspect-[21/9]" style={{ borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
          <Image src={cabinCoverage.feature.image} alt={cabinCoverage.feature.alt} fill sizes="100vw" className="object-cover object-center" priority={false} />
          <div className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(180deg, rgba(20,16,9,0) 42%, rgba(20,16,9,.55) 78%, ${BG} 100%)` }} />
          <span className="pointer-events-none absolute left-4 top-4 h-5 w-5 border-l border-t sm:left-6 sm:top-6" style={{ borderColor: "rgba(255,255,255,.45)" }} />
          <span className="pointer-events-none absolute bottom-16 right-4 h-5 w-5 border-b border-r sm:bottom-20 sm:right-6" style={{ borderColor: "rgba(255,255,255,.45)" }} />
          <div className="pointer-events-none absolute bottom-16 left-4 sm:bottom-20 sm:left-6">
            <span className="px-2.5 py-1 text-[0.55rem] uppercase tracking-[0.22em]" style={{ ...mono, color: TEXT, background: "rgba(20,16,9,0.6)", border: `1px solid ${LINE}` }}>
              Full overhead coverage
            </span>
          </div>
        </div>
      </figure>

      <div ref={grid.ref} className="mx-auto max-w-6xl px-5 pb-20 pt-14 sm:px-8 sm:pb-28 sm:pt-20">
        {/* three proof points — calm editorial row, no boxes */}
        <div className="grid gap-y-8 sm:grid-cols-3 sm:gap-x-10" style={revealStyle(grid)}>
          {cabinCoverage.points.map((pt, i) => (
            <div key={pt} className="sm:px-1">
              <p className="text-[0.7rem] tracking-[0.18em]" style={{ ...mono, color: DATUM }}>0{i + 1}</p>
              <p className="mt-3 max-w-xs text-base leading-relaxed" style={{ color: TEXT }}>{pt}</p>
              <span className="mt-4 block h-px w-10" style={{ background: accentOnDark, opacity: 0.5 }} />
            </div>
          ))}
        </div>

        {/* interactive colourways — tap a cabin to wear it */}
        <div className="mt-16 sm:mt-20" style={revealStyle(grid, 160)}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[0.66rem] uppercase tracking-[0.28em]" style={{ ...mono, color: SUB }}>
              Seven leather colourways · tap a cabin to wear it
            </p>
            <p className="text-[0.66rem] uppercase tracking-[0.18em]" style={{ ...mono, color: accentOnDark }}>
              Now: {COLOURS[index]?.name}
            </p>
          </div>

          <div className="mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:pb-0">
            {cabinCoverage.gallery.map((g, i) => {
              const ci = CABIN_COLOUR[i] ?? 0;
              const active = index === ci;
              return (
                <button
                  key={g.image}
                  type="button"
                  onClick={() => setIndex(ci)}
                  aria-label={`Show cabin in ${COLOURS[ci]?.name}`}
                  aria-pressed={active}
                  className="group relative aspect-[4/3] min-w-[72%] shrink-0 snap-start overflow-hidden rounded-xl text-left transition-transform sm:min-w-0"
                  style={{ background: SURFACE, boxShadow: active ? `0 0 0 2px ${accentOnDark}` : "none", outline: active ? "none" : `1px solid ${LINE}` }}
                >
                  <Image src={g.image} alt={g.alt} fill sizes="(min-width:640px) 24vw, 72vw" className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]" />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between px-3 py-2" style={{ background: "linear-gradient(180deg, rgba(20,16,9,0) 0%, rgba(20,16,9,.78) 100%)" }}>
                    <span className="text-[0.62rem] uppercase tracking-[0.16em]" style={{ ...mono, color: TEXT }}>{COLOURS[ci]?.name}</span>
                    <span className="h-3.5 w-3.5 rounded-full" style={{ background: COLOURS[ci]?.hex, boxShadow: active ? `0 0 0 2px ${BG}, 0 0 0 3.5px ${accentOnDark}` : "inset 0 1px 2px rgba(255,255,255,.25)" }} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* one conversion handoff */}
        <div className="mt-12 flex flex-col items-start gap-4 sm:mt-14 sm:flex-row sm:items-center sm:justify-between" style={revealStyle(grid, 260)}>
          <p className="max-w-md text-sm leading-relaxed" style={{ color: SUB }}>
            Measured to your make, model and year — edge to edge, no trimming, no gaps.
          </p>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <a href="#configurator" className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-7 py-3 text-[0.72rem] uppercase tracking-[0.16em] transition-transform hover:-translate-y-0.5" style={{ ...mono, background: TEXT, color: BG }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: DATUM }} />
              Build &amp; see your price
            </a>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="text-[0.66rem] uppercase tracking-[0.14em]" style={{ ...mono, color: SUB }}>
              or check the fit on WhatsApp →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
