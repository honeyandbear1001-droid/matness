"use client";

import { useEffect, useRef, useState } from "react";
import { BG2, TEXT, SUB, BRASS, DATUM, LINE, ONDARK, ONLIGHT } from "./theme";
import { useSwatch } from "./SwatchProvider";
import { processSteps, WHATSAPP_NUMBER } from "@/lib/site";

export default function ProcessStrip() {
  const { colour } = useSwatch();
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [focus, setFocus] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReduced(true);
      setShown(true);
      return;
    }
    const el = ref.current;
    if (!el) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setShown(true);
            io.disconnect();
          }
        });
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const last = processSteps.length - 1;
  const msg = `Hi MATNESS! I'd like to start a bespoke build for my car in ${colour.name} (${colour.code}). My make, model and year are:`;
  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

  const track = () => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      gtag?: (event: string, action: string, params?: Record<string, unknown>) => void;
    };
    w.gtag?.("event", "whatsapp_click", {
      location: "process_strip",
      label: "start_build",
      colour: colour.code,
    });
  };

  return (
    <section
      ref={ref}
      id="process"
      className="px-5 py-14 sm:px-8 sm:py-16"
      style={{ background: "rgba(27,20,14,0.58)", backdropFilter: "blur(2px)", color: TEXT, borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}
    >
      <div className="mx-auto max-w-6xl">
        {/* heading */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[0.7rem] uppercase tracking-[0.3em]" style={{ fontFamily: "var(--v2-mono)", color: BRASS }}>
            How it works
          </p>
          <h2 className="mt-4 text-[2rem] leading-[1.08] sm:text-4xl lg:text-[2.7rem]" style={{ fontFamily: "var(--v2-display)" }}>
            Four steps, measured to the millimetre
          </h2>
          <p className="mt-4 text-sm leading-relaxed sm:text-base" style={{ color: SUB }}>
            From your vehicle details to mats fitted in your cabin — exactly how a
            made-to-order set comes together. No showroom visit required.
          </p>
        </div>

        {/* timeline */}
        <ol className="mt-12 flex flex-col lg:mt-14 lg:flex-row">
          {processSteps.map((s, i) => (
            <li
              key={s.step}
              className="relative pl-12 pb-9 last:pb-0 lg:p-0 lg:px-4 lg:pt-12 lg:pb-0 lg:flex-1"
              style={{
                opacity: shown ? 1 : 0,
                transform: shown ? "none" : "translateY(14px)",
                transition: reduced ? undefined : "opacity .6s ease, transform .6s ease",
                transitionDelay: reduced ? undefined : `${i * 0.1}s`,
              }}
            >
              {/* continuous Datum measurement rule — vertical (mobile) / horizontal (desktop) */}
              {i < last && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[7px] top-[7px] bottom-0 w-px lg:left-1/2 lg:top-[7px] lg:bottom-auto lg:-right-1/2 lg:h-px lg:w-auto"
                  style={{ background: DATUM, opacity: 0.8 }}
                />
              )}

              {/* brass hallmark node, centred on the rule */}
              <span
                aria-hidden="true"
                className="absolute left-0 top-0 z-10 flex items-center justify-center rounded-full lg:left-1/2 lg:-translate-x-1/2"
                style={{ width: 14, height: 14, background: BG2, border: `1.5px solid ${BRASS}` }}
              >
                <span className="rounded-full" style={{ width: 4, height: 4, background: BRASS }} />
              </span>

              <div className="lg:text-center">
                <p className="text-[1.05rem] tracking-[0.1em]" style={{ fontFamily: "var(--v2-mono)", color: SUB }}>
                  {s.step}
                </p>
                <h3 className="mt-2 text-xl leading-snug sm:text-[1.4rem]" style={{ fontFamily: "var(--v2-display)", color: TEXT }}>
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed lg:mx-auto lg:max-w-[15rem]" style={{ color: SUB }}>
                  {s.desc}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {/* CTA — carries the live swatch colour into the WhatsApp prefill */}
        <div className="mt-12 flex flex-col items-center gap-3 lg:mt-14">
          <a
            href="#configurator"
            onClick={track}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            data-analytics="process-start-build"
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full px-9 text-[0.78rem] uppercase tracking-[0.18em] hover:-translate-y-0.5 focus-visible:outline-none focus:outline-none"
            style={{
              fontFamily: "var(--v2-mono)",
              background: colour.hex,
              color: colour.dark ? ONDARK : ONLIGHT,
              boxShadow: focus ? `0 0 0 2px ${BG2}, 0 0 0 4px ${BRASS}` : "0 18px 40px -22px #000",
              transition: "background .4s ease, color .4s ease, transform .2s ease, box-shadow .2s ease",
            }}
          >
            Start your build
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 8h9M8.5 3.5 13 8l-4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
          <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[0.8rem] font-semibold" style={{ color: SUB }}>
            or get a free quote on WhatsApp
          </a>
          <p className="text-[0.7rem] uppercase tracking-[0.22em]" style={{ fontFamily: "var(--v2-mono)", color: SUB }}>
            Building in <span style={{ color: colour.name === "Classic Black" || colour.name === "Mocca Brown" ? BRASS : colour.hex }}>{colour.name}</span> · ready in 5–7 days
          </p>
        </div>
      </div>
    </section>
  );
}
