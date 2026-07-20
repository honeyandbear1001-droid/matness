"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { LINE, TEXT } from "@/components/v2/theme";

const SLIDES = [
  { image: "/hero/slide-1.jpg", alt: "MATNESS — precision-fit leather car mats for 1,200+ vehicle templates, 50+ supported brands", href: "#configurator" },
  { image: "/hero/slide-2.jpg", alt: "MATNESS — redefining automotive luxury, one detail at a time. Meet founder Jessie Kang", href: "#configurator" },
];

const AUTOPLAY_MS = 6000;
const DRAG_THRESHOLD = 40;

export default function HeroSlider() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const drag = useRef<{ x: number; on: boolean; moved: boolean }>({ x: 0, on: false, moved: false });

  useEffect(() => {
    setReduced(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  }, []);

  useEffect(() => {
    if (paused || reduced || SLIDES.length < 2) return;
    const id = setInterval(() => setActive((i) => (i + 1) % SLIDES.length), AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [paused, reduced]);

  const go = (i: number) => setActive((i + SLIDES.length) % SLIDES.length);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") go(active + 1);
    if (e.key === "ArrowLeft") go(active - 1);
  };

  return (
    <section
      id="top"
      aria-label="Featured"
      className="relative w-full overflow-hidden bg-black"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="relative aspect-[3/2] w-full select-none"
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="MATNESS highlights"
        onKeyDown={onKey}
        onPointerDown={(e) => { drag.current = { x: e.clientX, on: true, moved: false }; }}
        onPointerMove={(e) => {
          if (!drag.current.on) return;
          if (Math.abs(e.clientX - drag.current.x) > 6) drag.current.moved = true;
        }}
        onPointerUp={(e) => {
          if (!drag.current.on) return;
          const dx = e.clientX - drag.current.x;
          drag.current.on = false;
          if (dx < -DRAG_THRESHOLD) go(active + 1);
          else if (dx > DRAG_THRESHOLD) go(active - 1);
        }}
      >
        <div
          className="flex h-full w-full"
          style={{
            transform: `translateX(-${active * 100}%)`,
            transition: reduced ? "none" : "transform .6s cubic-bezier(.22,1,.36,1)",
          }}
        >
          {SLIDES.map((s, i) => (
            <a
              key={s.image}
              href={s.href}
              className="relative h-full w-full shrink-0"
              aria-hidden={i !== active}
              tabIndex={i === active ? 0 : -1}
              onClick={(e) => { if (drag.current.moved) e.preventDefault(); }}
            >
              <Image
                src={s.image}
                alt={s.alt}
                fill
                priority={i === 0}
                sizes="100vw"
                className="object-cover"
              />
            </a>
          ))}
        </div>

        {/* arrows */}
        {SLIDES.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(active - 1)}
              aria-label="Previous slide"
              className="absolute left-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full sm:left-4 sm:h-11 sm:w-11"
              style={{ background: "rgba(20,16,9,.6)", border: `1px solid ${LINE}`, color: TEXT, backdropFilter: "blur(6px)" }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <button
              type="button"
              onClick={() => go(active + 1)}
              aria-label="Next slide"
              className="absolute right-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full sm:right-4 sm:h-11 sm:w-11"
              style={{ background: "rgba(20,16,9,.6)", border: `1px solid ${LINE}`, color: TEXT, backdropFilter: "blur(6px)" }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          </>
        )}

        {/* dots */}
        {SLIDES.length > 1 && (
          <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center gap-2 sm:bottom-5">
            {SLIDES.map((s, i) => (
              <button
                key={s.image}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === active}
                className="h-2 rounded-full transition-all"
                style={{ width: i === active ? 22 : 8, background: i === active ? TEXT : "rgba(255,255,255,.4)" }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
