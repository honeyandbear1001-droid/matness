"use client";

import Image from "next/image";
import { BG, SURFACE, TEXT, SUB, BRASS, DATUM, LINE } from "./theme";

const STATS = [
  { v: "1,200+", k: "Vehicle templates" },
  { v: "50+", k: "Marques fitted" },
  { v: "2×", k: "Independent certs" },
  { v: "5–7 days", k: "Atelier build" },
];

export default function FounderTrust() {
  return (
    <section id="atelier" className="px-5 py-20 sm:px-8 sm:py-28" style={{ background: "rgba(20,16,9,0.58)", backdropFilter: "blur(2px)", color: TEXT }}>
      <div className="mx-auto max-w-6xl">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* portrait — fills its column on desktop */}
          <div className="relative mx-auto w-full max-w-md lg:mx-0 lg:max-w-none">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.5rem]" style={{ boxShadow: "0 50px 110px -45px #000", outline: `1px solid ${LINE}` }}>
              <Image src="/founder/founder-fan.jpg" alt="Jessie Kang, founder of MATNESS, with the leather colour range" fill sizes="(min-width:1024px) 48vw, 90vw" className="object-cover object-top" />
            </div>
            <div className="absolute -bottom-6 -right-4 hidden h-44 w-36 overflow-hidden rounded-2xl sm:block lg:h-52 lg:w-40" style={{ boxShadow: "0 24px 60px -28px #000", outline: `4px solid ${BG}` }}>
              <Image src="/founder/founder-chin.jpg" alt="Jessie Kang" fill sizes="176px" className="object-cover object-top" />
            </div>
          </div>

          {/* story */}
          <div>
            <p className="text-[0.7rem] uppercase tracking-[0.3em]" style={{ fontFamily: "var(--v2-mono)", color: BRASS }}>Meet the Founder</p>
            <h2 className="mt-4 text-[2.4rem] leading-[1.05] sm:text-5xl lg:text-[3.4rem]" style={{ fontFamily: "var(--v2-display)" }}>Jessie Kang</h2>
            <p className="mt-1 text-[0.72rem] uppercase tracking-[0.22em]" style={{ fontFamily: "var(--v2-mono)", color: DATUM }}>Founder · MATNESS Atelier</p>
            <p className="mt-6 max-w-xl text-base leading-relaxed sm:text-lg" style={{ color: SUB }}>
              Driven by a passion for craftsmanship and automotive excellence, Jessie
              founded MATNESS to create custom-made leather mats that elevate every
              drive — measured to the millimetre, finished by hand.
            </p>
            <blockquote className="mt-7 max-w-xl border-l-2 pl-6" style={{ borderColor: BRASS }}>
              <p className="text-xl italic leading-snug sm:text-2xl" style={{ fontFamily: "var(--v2-display)", color: TEXT }}>
                “Luxury is found in the details. Every material, every stitch, and every finish matters.”
              </p>
              <footer className="mt-4 text-lg italic" style={{ fontFamily: "var(--v2-display)", color: SUB }}>— Jessie Kang</footer>
            </blockquote>

            <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl sm:grid-cols-4" style={{ background: LINE }}>
              {STATS.map((s) => (
                <div key={s.k} className="p-5" style={{ background: SURFACE }}>
                  <p className="text-2xl" style={{ fontFamily: "var(--v2-display)", color: TEXT }}>{s.v}</p>
                  <p className="mt-1 text-[0.62rem] uppercase tracking-[0.18em]" style={{ fontFamily: "var(--v2-mono)", color: SUB }}>{s.k}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
