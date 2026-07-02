"use client";

import { useEffect, useRef, useState } from "react";
import {
  SURFACE,
  SURFACE2,
  BG2,
  TEXT,
  SUB,
  BRASS,
  DATUM,
  LINE,
  ONDARK,
  ONLIGHT,
} from "@/components/v2/theme";
import { useSwatch } from "@/components/v2/SwatchProvider";
import { offer } from "@/lib/site";

const mono = { fontFamily: "var(--v2-mono)" } as const;

/* Brass hallmark tick — the one sanctioned brass usage: a struck assay mark. */
function HallmarkTick() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="block">
      <circle cx="10" cy="10" r="9" fill="none" stroke={BRASS} strokeWidth="1" opacity="0.45" />
      <path
        d="M5.6 10.3 L8.7 13.3 L14.4 6.7"
        fill="none"
        stroke={BRASS}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* Quiet hairline divider between value lines — calm, not a busy dashed ruler. */
function TickRule({ className = "" }: { className?: string }) {
  return <div className={className} aria-hidden="true" style={{ height: 1, background: LINE }} />;
}

export default function ValueStack() {
  const { colour } = useSwatch();
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const reveal = (i: number) => ({
    opacity: shown ? 1 : 0,
    transform: shown ? "none" : "translateY(16px)",
    transition: "opacity .6s ease, transform .6s ease",
    transitionDelay: `${i * 60}ms`,
  });

  const trackCta = () => {
    if (typeof window !== "undefined" && typeof window.gtag === "function") {
      window.gtag("event", "select_promotion", {
        promotion_name: "value_stack_colour_match",
        cta_location: "value_stack",
      });
    }
  };

  return (
    <section
      ref={ref}
      id="included"
      className="px-5 py-20 sm:px-8 sm:py-28"
      style={{ background: "rgba(27,20,14,0.6)", backdropFilter: "blur(2px)", color: TEXT }}
    >
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div style={reveal(0)}>
          <p className="text-[0.7rem] uppercase tracking-[0.3em]" style={{ ...mono, color: BRASS }}>
            {offer.eyebrow}
          </p>
          <span className="mt-4 block h-px w-12" style={{ background: DATUM }} aria-hidden="true" />
          <h2
            className="mt-5 max-w-3xl leading-[1.05]"
            style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(2rem, 5vw, 3.4rem)" }}
          >
            {offer.title}
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: SUB }}>
            {offer.sub}
          </p>
        </div>

        {/* Assay list — two-column, tick-ruler dividers */}
        <ul className="mt-12 flex list-none flex-col p-0 md:grid md:grid-cols-2 md:gap-x-14">
          {offer.includes.map((inc, idx) => {
            // First item of each desktop column (idx 0 & 1) has no rule above it;
            // on mobile only idx 0 has none.
            const ruleClass =
              idx === 0 ? "hidden" : idx === 1 ? "block md:hidden" : "block";
            return (
              <li key={inc.item}>
                <TickRule className={ruleClass} />
                <div className="flex items-start gap-4 py-5" style={reveal(idx + 1)}>
                  <span className="mt-0.5 shrink-0">
                    <HallmarkTick />
                  </span>
                  <div>
                    <p className="text-[1.02rem] font-semibold leading-snug" style={{ color: TEXT }}>
                      {inc.item}
                    </p>
                    <p className="mt-1.5 text-[0.92rem] leading-relaxed" style={{ color: SUB }}>
                      {inc.desc}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Honest price anchor */}
        <div className="mt-12 max-w-3xl" style={reveal(offer.includes.length + 1)}>
          <span className="mb-4 block h-px w-12" style={{ background: DATUM }} aria-hidden="true" />
          <p className="text-base leading-relaxed sm:text-lg" style={{ color: SUB }}>
            Weigh it honestly:{" "}
            <span style={{ color: TEXT }}>
              a MATNESS commission costs less than re-trimming a single footwell
            </span>
            , and it outlasts the bargain mats most owners bin and re-buy season after season.
            Set against the cabin of the car it rides in every day, it is the one surface you
            actually touch on every drive.
          </p>
        </div>

        {/* Bonus — free colour-match callout (brass hairline) + CTA */}
        <div
          className="mt-12 overflow-hidden rounded-[1.5rem]"
          style={{
            background: SURFACE2,
            border: `1px solid ${BRASS}59`,
            boxShadow: "0 36px 90px -50px #000",
            ...reveal(offer.includes.length + 2),
          }}
        >
          <div className="flex flex-col gap-7 p-7 sm:p-9 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
            <div className="lg:max-w-xl">
              <span
                className="inline-block rounded-full px-3 py-1 text-[0.6rem] uppercase tracking-[0.24em]"
                style={{ ...mono, background: BG2, color: BRASS, border: `1px solid ${BRASS}40` }}
              >
                Included free · No deposit
              </span>
              <h3
                className="mt-4 text-2xl leading-tight sm:text-3xl"
                style={{ fontFamily: "var(--v2-display)", color: TEXT }}
              >
                {offer.bonus.label}
              </h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed" style={{ color: SUB }}>
                {offer.bonus.detail}
              </p>
            </div>

            <div className="shrink-0">
              <a
                href="#configurator"
                onClick={trackCta}
                className="inline-flex min-h-[52px] items-center justify-center rounded-full px-8 text-center text-[0.8rem] uppercase tracking-[0.15em] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:[outline-color:#EFE7D8]"
                style={{
                  ...mono,
                  background: colour.hex,
                  color: colour.dark ? ONDARK : ONLIGHT,
                  transition: "background .4s",
                }}
              >
                {offer.cta}
              </a>
              <p
                className="mt-3 text-center text-[0.62rem] uppercase tracking-[0.2em] lg:text-right"
                style={{ ...mono, color: SUB }}
              >
                Start with a free quote
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
