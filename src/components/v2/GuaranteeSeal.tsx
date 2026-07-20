"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { TEXT, SUB, BRASS, DATUM, LINE } from "@/components/v2/theme";
import { useSwatch } from "@/components/v2/SwatchProvider";
import { guarantee } from "@/lib/site";

/* Beaded rim of the wax-seal — static ring of nodes around the hallmark.
 * Coordinates rounded so SSR (Node) and client (browser) produce identical
 * strings — float drift in the last decimals causes a hydration mismatch. */
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const BEADS = Array.from({ length: 52 }, (_, i) => {
  const a = (i / 52) * Math.PI * 2;
  return { x: r3(100 + Math.cos(a) * 91), y: r3(100 + Math.sin(a) * 91) };
});

/* The recurring 'M' hallmark, scaled up here as a struck brass foil seal. */
function Hallmark() {
  return (
    <svg viewBox="0 0 200 200" role="presentation" aria-hidden="true" className="h-full w-full">
      <defs>
        <radialGradient id="seal-face" cx="38%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#EBD4A1" />
          <stop offset="46%" stopColor={BRASS} />
          <stop offset="100%" stopColor="#7B5D26" />
        </radialGradient>
        <linearGradient id="seal-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EAD09A" />
          <stop offset="100%" stopColor="#856528" />
        </linearGradient>
        <radialGradient id="seal-hi" cx="34%" cy="26%" r="60%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>
      {BEADS.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r="2.7" fill="url(#seal-rim)" />
      ))}
      <circle cx="100" cy="100" r="85" fill="url(#seal-face)" stroke="url(#seal-rim)" strokeWidth="3" />
      <circle cx="100" cy="100" r="77" fill="none" stroke="rgba(40,28,8,0.45)" strokeWidth="1" />
      <circle cx="100" cy="100" r="73" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
      <circle cx="100" cy="100" r="85" fill="url(#seal-hi)" />
      {/* engraved monogram: light underlay + dark face for an intaglio strike */}
      <text x="100" y="134" textAnchor="middle" fontSize="104" fill="#F1DDAF" style={{ fontFamily: "var(--v2-display)" }}>M</text>
      <text x="100" y="132.5" textAnchor="middle" fontSize="104" fill="#5A4216" style={{ fontFamily: "var(--v2-display)" }}>M</text>
    </svg>
  );
}

/* Datum precision tick — the brand's measurement mark, not decoration. */
function DatumTick() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="shrink-0">
      <line x1="2" y1="12" x2="16" y2="12" stroke={DATUM} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="20" cy="12" r="2.4" fill={DATUM} />
    </svg>
  );
}

export default function GuaranteeSeal() {
  const { colour } = useSwatch();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setVisible(true);
            io.disconnect();
          }
        });
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const ease = "cubic-bezier(0.22,1,0.36,1)";
  const sealScale = reduced ? 1 : visible ? 1 : 0.92;

  return (
    <section
      id="guarantee"
      className="px-5 py-20 sm:px-8 sm:py-28"
      style={{ background: "rgba(27,20,14,0.58)", backdropFilter: "blur(2px)", color: TEXT }}
    >
      <div
        ref={ref}
        className="mx-auto max-w-3xl text-center"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? "translateY(0)" : "translateY(18px)",
          transition: `opacity 700ms ${ease}, transform 700ms ${ease}`,
        }}
      >
        <p
          className="text-[0.7rem] uppercase tracking-[0.3em]"
          style={{ fontFamily: "var(--v2-mono)", color: BRASS }}
        >
          {guarantee.eyebrow}
        </p>

        <h2
          className="mx-auto mt-4 leading-[1.04]"
          style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(2.2rem,6vw,3.6rem)" }}
        >
          {guarantee.title}
        </h2>

        {/* single hairline accent — recoloured by the active swatch */}
        <span
          aria-hidden="true"
          className="mx-auto mt-6 block h-px w-16 rounded-full"
          style={{ background: colour.hex }}
        />

        <p
          className="mx-auto mt-6 max-w-2xl text-base leading-relaxed sm:text-lg"
          style={{ color: SUB }}
        >
          {guarantee.body}
        </p>

        {/* pledges — calm hairline columns, each struck with a Datum precision tick */}
        <ul className="mx-auto mt-10 grid max-w-2xl gap-x-9 gap-y-5 text-left sm:grid-cols-3">
          {guarantee.points.map((point, i) => (
            <li
              key={point}
              className={`flex items-start gap-3 sm:flex-col sm:gap-3 ${i > 0 ? "sm:border-l sm:pl-6" : ""}`}
              style={{ borderColor: LINE }}
            >
              <DatumTick />
              <span className="text-[0.95rem] leading-snug" style={{ color: TEXT }}>
                {point}
              </span>
            </li>
          ))}
        </ul>

        {/* hallmark culmination + founder signature */}
        <div className="mt-14 flex flex-col items-center justify-center gap-7 sm:flex-row sm:gap-10">
          <div
            className="relative"
            style={{
              width: "clamp(8.5rem,24vw,11rem)",
              height: "clamp(8.5rem,24vw,11rem)",
              filter: "drop-shadow(0 24px 40px rgba(0,0,0,0.55))",
              opacity: visible ? 1 : 0,
              transform: `scale(${sealScale})`,
              transition: `opacity 800ms ${ease} 120ms, transform 800ms ${ease} 120ms`,
            }}
          >
            <Hallmark />
          </div>

          <div className="flex items-center gap-4">
            <div
              className="relative hidden aspect-square w-14 shrink-0 overflow-hidden rounded-full sm:block"
              style={{ outline: `1px solid ${LINE}`, boxShadow: "0 10px 26px -12px #000" }}
            >
              <Image
                src="/founder/founder-portrait.jpg"
                alt="Jessie Kang, founder of MATNESS"
                fill
                sizes="56px"
                className="object-cover object-top"
              />
            </div>
            <div className="text-center sm:text-left">
              <p
                className="text-3xl leading-none italic sm:text-[2.4rem]"
                style={{ fontFamily: "var(--v2-display)", color: TEXT }}
              >
                {guarantee.signature}
              </p>
              <p
                className="mt-2 text-[0.68rem] uppercase tracking-[0.24em]"
                style={{ fontFamily: "var(--v2-mono)", color: SUB }}
              >
                {guarantee.signatureRole}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
