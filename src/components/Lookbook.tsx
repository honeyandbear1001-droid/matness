"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { lookbook } from "@/lib/site";
import SectionHeading from "./SectionHeading";
import Reveal from "./Reveal";

type Item = { image: string; title: string; subtitle: string };

const items: Item[] = [
  ...lookbook.signature.map((s) => ({
    image: s.image,
    title: s.car,
    subtitle: s.colour,
  })),
  ...lookbook.craft.map((c) => ({
    image: c.image,
    title: c.label,
    subtitle: "From the MATNESS catalogue",
  })),
];

function ExpandIcon() {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-sm transition group-hover:border-primary/60 group-hover:text-primary">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path d="M15 3h6v6M21 3l-9 9M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" />
      </svg>
    </span>
  );
}

export default function Lookbook() {
  const [active, setActive] = useState<number | null>(null);
  const isOpen = active !== null;

  const triggerRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const open = useCallback((i: number) => {
    triggerRef.current = document.activeElement as HTMLElement;
    setActive(i);
  }, []);
  const close = useCallback(() => setActive(null), []);
  const step = useCallback(
    (dir: number) =>
      setActive((cur) =>
        cur === null ? cur : (cur + dir + items.length) % items.length
      ),
    []
  );

  // Body scroll lock + keyboard (Esc / arrows / Tab-trap) + focus management
  useEffect(() => {
    if (!isOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        return;
      }
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "Tab") {
        const focusables = dialogRef.current?.querySelectorAll<HTMLElement>("button");
        if (!focusables || focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    // move focus into the dialog
    closeRef.current?.focus();

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      // restore focus to whatever opened the lightbox
      triggerRef.current?.focus();
    };
  }, [isOpen, close, step]);

  const sigCount = lookbook.signature.length;

  return (
    <section id="lookbook" className="container-px section-y">
      <SectionHeading
        eyebrow={lookbook.eyebrow}
        title={
          <>
            Fitted to the World&rsquo;s{" "}
            <span className="text-gold">Finest Cars</span>
          </>
        }
        sub={lookbook.sub}
      />

      {/* Signature Series — per-vehicle spreads (titles are baked into the art,
          so we don't overlay a duplicate caption; just an expand affordance). */}
      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {lookbook.signature.map((s, i) => (
          <Reveal key={s.image} delay={(i % 3) * 80}>
            <button
              type="button"
              onClick={() => open(i)}
              className="group relative block w-full overflow-hidden rounded-2xl border border-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              aria-label={`View ${s.car} in ${s.colour} — enlarge`}
            >
              <div className="relative aspect-[7/5] overflow-hidden">
                <Image
                  src={s.image}
                  alt={`MATNESS Signature Series floor mats — ${s.car} in ${s.colour}`}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
              </div>
              <span className="absolute right-3 top-3">
                <ExpandIcon />
              </span>
            </button>
          </Reveal>
        ))}
      </div>

      {/* Craft & materials explainers — clean caption below; lightbox to read. */}
      <Reveal className="mt-14">
        <p className="eyebrow justify-center text-center">Craft &amp; Materials</p>
      </Reveal>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {lookbook.craft.map((c, i) => (
          <Reveal key={c.image} delay={(i % 3) * 80}>
            <button
              type="button"
              onClick={() => open(sigCount + i)}
              className="group block w-full overflow-hidden rounded-2xl border border-white/[0.06] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              aria-label={`${c.label} — enlarge`}
            >
              <div className="relative aspect-[7/5] overflow-hidden">
                <Image
                  src={c.image}
                  alt={c.label}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <span className="absolute right-3 top-3">
                  <ExpandIcon />
                </span>
              </div>
              <p className="flex items-center justify-between gap-2 p-4 text-sm font-medium leading-snug text-foreground/90">
                {c.label}
              </p>
            </button>
          </Reveal>
        ))}
      </div>

      {/* Lightbox */}
      {isOpen && active !== null && (
        <div
          ref={dialogRef}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`${items[active].title} — ${items[active].subtitle}`}
          onClick={close}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:right-6 sm:top-6"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); step(-1); }}
            aria-label="Previous"
            className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:left-6"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); step(1); }}
            aria-label="Next"
            className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:right-6"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>

          <figure
            className="flex max-h-full max-w-6xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={items[active].image}
              alt={`${items[active].title} — ${items[active].subtitle}`}
              width={1600}
              height={1137}
              sizes="(min-width: 1152px) 1152px, 92vw"
              className="h-auto max-h-[82vh] w-auto rounded-lg object-contain"
            />
            <figcaption className="mt-4 text-center">
              <p className="text-xs uppercase tracking-widest text-primary">
                {items[active].subtitle}
              </p>
              <p className="mt-1 font-serif text-lg text-white">
                {items[active].title}
              </p>
            </figcaption>
          </figure>
        </div>
      )}
    </section>
  );
}
