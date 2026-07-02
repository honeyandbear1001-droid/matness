"use client";

import Image from "next/image";
import { useState } from "react";
import { WHATSAPP_NUMBER } from "@/lib/site";

/* SIGILLUM — "The Hallmark". A quiet-luxury maison built around one gold
 * embossed MATNESS wax-seal. The flex is reduction: vast vellum, lapidary
 * Cormorant caps, a single rotating leather-tone wash per section. */

const VELLUM = "#E8E1D3";
const INK = "#221912";
const GOLD = "#A17C3C";

// One tonal leather wash per section, rotating.
const TONES = [
  { name: "Canyon Tan", hex: "#B0612E", image: "/product/canyon-tan.jpg" },
  { name: "Mocca", hex: "#43332A", image: "/product/mocca-brown.jpg" },
  { name: "Bordeaux", hex: "#5A2230", image: "/product/bordeaux.jpg" },
];

function Seal({
  size,
  displayClass,
  monoClass,
  variant = "solid",
  tone = INK,
}: {
  size: number;
  displayClass: string;
  monoClass: string;
  variant?: "solid" | "watermark";
  tone?: string;
}) {
  if (variant === "watermark") {
    return (
      <div
        aria-hidden
        className="flex select-none flex-col items-center justify-center rounded-full text-center"
        style={{
          width: size,
          height: size,
          color: tone,
          opacity: 0.07,
          border: `${Math.max(2, size * 0.012)}px solid ${tone}`,
          boxShadow: `inset 0 ${size * 0.01}px ${size * 0.03}px rgba(0,0,0,.4)`,
        }}
      >
        <div
          className="flex flex-col items-center justify-center rounded-full"
          style={{
            width: size * 0.82,
            height: size * 0.82,
            border: `${Math.max(1, size * 0.006)}px solid ${tone}`,
          }}
        >
          <span
            className={displayClass}
            style={{ fontSize: size * 0.14, letterSpacing: size * 0.012, fontWeight: 500 }}
          >
            MATNESS
          </span>
          <span className={monoClass} style={{ fontSize: size * 0.05, letterSpacing: 2, marginTop: size * 0.02 }}>
            EST · KL
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="group relative flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full"
      style={{
        width: size,
        height: size,
        background: "radial-gradient(circle at 36% 30%, #E3C682 0%, #A17C3C 46%, #6E5326 100%)",
        boxShadow:
          "inset 0 2px 5px rgba(255,255,255,.55), inset 0 -5px 10px rgba(0,0,0,.45), 0 8px 22px rgba(0,0,0,.20)",
      }}
    >
      <div
        className="flex flex-col items-center justify-center rounded-full text-center"
        style={{
          width: size * 0.8,
          height: size * 0.8,
          border: `${Math.max(1, size * 0.008)}px solid rgba(255,255,255,.35)`,
          boxShadow: "inset 0 1px 2px rgba(0,0,0,.35)",
        }}
      >
        <span
          className={displayClass}
          style={{
            fontSize: size * 0.145,
            letterSpacing: size * 0.012,
            fontWeight: 600,
            color: "#3F2F14",
            textShadow: "0 1px 0 rgba(255,255,255,.30)",
          }}
        >
          MATNESS
        </span>
        <span
          className={monoClass}
          style={{
            fontSize: size * 0.052,
            letterSpacing: 2.5,
            marginTop: size * 0.025,
            color: "#3F2F14",
            opacity: 0.85,
          }}
        >
          EST · KL
        </span>
      </div>
      {/* one restrained specular sweep on hover/enter */}
      <div
        className="pointer-events-none absolute inset-0 -translate-x-[130%] transition-transform duration-700 ease-out group-hover:translate-x-[130%]"
        style={{
          background:
            "linear-gradient(105deg, transparent 38%, rgba(255,255,255,.55) 50%, transparent 62%)",
        }}
      />
    </div>
  );
}

function Marker({ index, label, monoClass }: { index: string; label: string; monoClass: string }) {
  return (
    <div className="flex items-center justify-center gap-4">
      <span style={{ width: 36, height: 1, background: GOLD, opacity: 0.5 }} />
      <span className={monoClass} style={{ color: GOLD, fontSize: 11, letterSpacing: 4 }}>
        {index} · {label}
      </span>
      <span style={{ width: 36, height: 1, background: GOLD, opacity: 0.5 }} />
    </div>
  );
}

export default function SigillumPreview({
  displayClass,
  bodyClass,
  monoClass,
}: {
  displayClass: string;
  bodyClass: string;
  monoClass: string;
}) {
  const [tone, setTone] = useState(0);
  const active = TONES[tone];
  const msg =
    "Hello MATNESS — I'd like to commission a bespoke dual-layer leather mat set. Luxurious inside out.";

  return (
    <div className={bodyClass} style={{ backgroundColor: VELLUM, color: INK }}>
      {/* preview banner */}
      <div
        className="flex items-center justify-between px-5 py-2"
        style={{ borderBottom: `1px solid rgba(34,25,18,.15)`, fontSize: 12 }}
      >
        <span className={monoClass} style={{ letterSpacing: 3, color: GOLD }}>
          SIGILLUM · THE HALLMARK
        </span>
        <a href="/previews" className={monoClass} style={{ color: INK, letterSpacing: 1 }}>
          ← all previews
        </a>
      </div>

      {/* ───────────────────────── HERO ───────────────────────── */}
      <section className="relative mx-auto flex max-w-5xl flex-col items-center px-6 pt-24 pb-28 text-center sm:pt-32">
        <Seal size={92} displayClass={displayClass} monoClass={monoClass} />
        <p
          className={monoClass}
          style={{ marginTop: 40, color: GOLD, fontSize: 12, letterSpacing: 6 }}
        >
          BESPOKE LEATHER · KL / SG
        </p>
        <h1
          className={displayClass}
          style={{
            marginTop: 24,
            fontWeight: 500,
            lineHeight: 0.95,
            letterSpacing: "0.04em",
            fontSize: "clamp(3.5rem, 16vw, 11rem)",
          }}
        >
          MATNESS
        </h1>
        <p
          className={displayClass}
          style={{
            marginTop: 18,
            fontSize: "clamp(1.1rem, 3vw, 1.9rem)",
            letterSpacing: "0.32em",
            textTransform: "uppercase",
            opacity: 0.8,
          }}
        >
          Luxurious Inside Out
        </p>

        <div className="relative mx-auto mt-16 w-full max-w-md overflow-hidden">
          <div className="relative aspect-[4/5] w-full overflow-hidden">
            <Image
              src="/founder/founder-portrait.jpg"
              alt="MATNESS founder Jessie Kang"
              fill
              sizes="(max-width: 640px) 90vw, 28rem"
              className="object-cover"
              style={{ filter: "grayscale(12%) contrast(1.02)" }}
              priority
            />
          </div>
        </div>

        <a
          href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-16 inline-flex min-h-[44px] items-center gap-3 px-8 py-3"
          style={{ border: `1px solid ${INK}`, color: INK }}
        >
          <span className={monoClass} style={{ fontSize: 12, letterSpacing: 3 }}>
            COMMISSION A SET
          </span>
        </a>
      </section>

      {/* ──────────────── COLOURWAY / LEATHER BEAT (rotating wash) ──────────────── */}
      <section
        className="relative overflow-hidden px-6 py-28"
        style={{ backgroundColor: active.hex, color: VELLUM, transition: "background-color .8s ease" }}
      >
        {/* (1) large faint tonal deboss watermark behind the section */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Seal size={560} displayClass={displayClass} monoClass={monoClass} variant="watermark" tone={VELLUM} />
        </div>

        <div className="relative mx-auto max-w-5xl">
          <Marker index="I" label="THE LEATHER" monoClass={monoClass} />
          <h2
            className={displayClass}
            style={{
              marginTop: 28,
              textAlign: "center",
              fontWeight: 500,
              letterSpacing: "0.05em",
              fontSize: "clamp(2rem, 6vw, 4rem)",
            }}
          >
            One Hide. One Tone.
          </h2>

          <div className="mt-14 grid items-center gap-10 md:grid-cols-2">
            <div className="relative aspect-[4/5] w-full overflow-hidden" style={{ boxShadow: "0 24px 60px rgba(0,0,0,.35)" }}>
              <Image
                src={active.image}
                alt={`${active.name} dual-layer leather footwell`}
                fill
                sizes="(max-width: 768px) 90vw, 36rem"
                className="object-cover"
              />
            </div>

            <div>
              <p
                className={bodyClass}
                style={{ fontSize: 16, lineHeight: 1.8, opacity: 0.85, maxWidth: "34ch" }}
              >
                Dual-layer, hand-finished, cut to your footwell. Choose a single
                tonal wash — the maison commits to one hide per commission, never
                a sampler.
              </p>

              <div className="mt-10 flex flex-wrap gap-3">
                {TONES.map((t, i) => (
                  <button
                    key={t.name}
                    onClick={() => setTone(i)}
                    className="min-h-[44px] px-5 py-2"
                    style={{
                      border: `1px solid ${i === tone ? VELLUM : "rgba(232,225,211,.4)"}`,
                      backgroundColor: i === tone ? "rgba(232,225,211,.12)" : "transparent",
                      color: VELLUM,
                    }}
                  >
                    <span className={monoClass} style={{ fontSize: 11, letterSpacing: 2 }}>
                      {t.name.toUpperCase()}
                    </span>
                  </button>
                ))}
              </div>

              <p className={monoClass} style={{ marginTop: 22, fontSize: 11, letterSpacing: 3, opacity: 0.7 }}>
                SELECTED — {active.name.toUpperCase()} · {active.hex}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ──────────────────── FOUNDER / PROOF BEAT ──────────────────── */}
      <section className="relative mx-auto max-w-5xl px-6 py-28 text-center">
        <Marker index="II" label="THE MAKER" monoClass={monoClass} />
        <div className="mt-12 flex justify-center">
          <Seal size={64} displayClass={displayClass} monoClass={monoClass} />
        </div>
        <blockquote
          className={displayClass}
          style={{
            margin: "32px auto 0",
            maxWidth: "22ch",
            fontWeight: 500,
            fontSize: "clamp(1.6rem, 5vw, 3rem)",
            lineHeight: 1.15,
            letterSpacing: "0.02em",
          }}
        >
          “Every seam is signed before it is sold.”
        </blockquote>
        <p className={monoClass} style={{ marginTop: 20, fontSize: 12, letterSpacing: 3, color: GOLD }}>
          JESSIE KANG · FOUNDER
        </p>

        <div className="relative mx-auto mt-16 w-full max-w-sm overflow-hidden">
          <div className="relative aspect-[4/5] w-full overflow-hidden">
            <Image
              src="/founder/founder-fan.jpg"
              alt="Jessie Kang with the MATNESS leather swatch fan"
              fill
              sizes="(max-width: 640px) 90vw, 24rem"
              className="object-cover"
              style={{ filter: "grayscale(12%)" }}
            />
          </div>
        </div>
      </section>

      {/* ─────────────────────────── CTA ─────────────────────────── */}
      <section
        className="relative px-6 py-28 text-center"
        style={{ borderTop: `1px solid rgba(34,25,18,.15)` }}
      >
        <h2
          className={displayClass}
          style={{ fontWeight: 500, letterSpacing: "0.05em", fontSize: "clamp(2rem, 6vw, 4rem)" }}
        >
          Bear the Hallmark
        </h2>
        <p className={bodyClass} style={{ margin: "20px auto 0", maxWidth: "40ch", opacity: 0.75, lineHeight: 1.7 }}>
          One conversation. One commission. The seal is applied only when it is
          worthy of it.
        </p>

        {/* (3) the seal on the CTA button */}
        <a
          href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group mx-auto mt-12 inline-flex min-h-[44px] items-center gap-4 py-2 pl-2 pr-8"
          style={{ border: `1px solid ${INK}`, color: INK, borderRadius: 999 }}
        >
          <Seal size={48} displayClass={displayClass} monoClass={monoClass} />
          <span className={monoClass} style={{ fontSize: 13, letterSpacing: 3 }}>
            ENQUIRE ON WHATSAPP
          </span>
        </a>

        <p className={monoClass} style={{ marginTop: 56, fontSize: 11, letterSpacing: 4, opacity: 0.5 }}>
          MATNESS · LUXURIOUS INSIDE OUT · KL / SG
        </p>
      </section>
    </div>
  );
}
