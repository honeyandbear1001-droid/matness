"use client";

import { useEffect, useRef, useState } from "react";
import { TEXT, SUB, BRASS, DATUM, LINE } from "@/components/v2/theme";
import { layers, WHATSAPP_NUMBER } from "@/lib/site";

/* ============================================================================
 *  THE SECTIONAL BUILD — a scroll-scrubbed 3D assembly (Higgsfield render).
 *  As you scroll the pinned stage, the mat's five layers explode apart and
 *  reassemble; the layer names reveal in step. Canvas frame-scrub = smooth and
 *  identical on mobile + desktop. Frames in /public/assembly.
 * ========================================================================== */
const FRAME_COUNT = 90;
const framePath = (i: number) => `/assembly/frame-${String(i).padStart(3, "0")}.jpg`;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export default function LayerStack() {
  const track = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgs = useRef<HTMLImageElement[]>([]);
  const last = useRef(-1);
  const [p, setP] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const arr: HTMLImageElement[] = [];
    for (let i = 1; i <= FRAME_COUNT; i++) { const im = new Image(); im.src = framePath(i); arr.push(im); }
    imgs.current = arr;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    // reduce-motion only softens the layer-name reveal; the scroll-scrub itself is
    // user-driven, so it runs for everyone (incl. mobile + reduce-motion).
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    const draw = (idx: number) => {
      const im = imgs.current[idx];
      if (!canvas || !ctx || !im || !im.complete || im.naturalWidth === 0) return;
      const cw = canvas.width, ch = canvas.height;
      const s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
      const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(im, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    };
    const size = () => {
      if (!canvas) return;
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      last.current = -1; // force redraw at new size
    };

    // Continuous rAF poll — reliable on iOS where scroll events stall mid-momentum.
    // Idle frames only read scrollY (cheap); layout read + draw happen on change,
    // resize work behind a dirty flag — no 60×/s layout thrash when still.
    let rafId = 0;
    let lastScroll = -1;
    let dirty = true;
    const markDirty = () => { dirty = true; };
    const tick = () => {
      if (dirty) { dirty = false; size(); }
      const y = window.scrollY || window.pageYOffset || 0;
      if (y !== lastScroll || last.current < 0) {
        lastScroll = y;
        const el = track.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          const total = rect.height - window.innerHeight;
          const prog = total > 0 ? clamp(-rect.top / total) : 0;
          const idx = Math.round(prog * (FRAME_COUNT - 1));
          if (idx !== last.current) { last.current = idx; draw(idx); }
          setP((prev) => (Math.abs(prev - prog) > 0.004 ? prog : prev));
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    imgs.current.forEach((im) => { im.decode?.().then(() => draw(last.current >= 0 ? last.current : 0)).catch(() => {}); });
    window.addEventListener("resize", markDirty);
    window.addEventListener("orientationchange", markDirty);
    window.visualViewport?.addEventListener("resize", markDirty);
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", markDirty);
      window.removeEventListener("orientationchange", markDirty);
      window.visualViewport?.removeEventListener("resize", markDirty);
    };
  }, []);

  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi MATNESS! Tell me about the 5-layer build for my car. My vehicle is: ")}`;

  return (
    <section ref={track} id="build" className="relative" style={{ height: "280vh", background: "rgba(20,16,9,0.5)", backdropFilter: "blur(2px)", color: TEXT }}>
      <div className="sticky top-[68px] flex h-[calc(100svh-68px)] items-center overflow-hidden lg:top-0 lg:h-[100svh]">
        <div className="container-px mx-auto grid w-full max-w-6xl items-center gap-5 lg:grid-cols-2 lg:gap-12">
          {/* copy + revealing layer list */}
          <div className="order-2 lg:order-1">
            <p className="text-[0.7rem] uppercase tracking-[0.32em]" style={{ fontFamily: "var(--v2-mono)", color: BRASS }}>
              The Sectional Build
            </p>
            <h2 className="mt-3 leading-[1.03] sm:mt-4" style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(2rem, 5.5vw, 3.6rem)" }}>
              Two layers you see.<br />Five that do the work.
            </h2>
            <p className="mt-4 hidden max-w-md text-base leading-relaxed sm:block sm:text-lg" style={{ color: "rgba(239,231,216,.82)" }}>
              Full-grain leather over a sculpted core — engineered in five precise layers for silence, grip and a fit that never shifts. Scroll to take it apart.
            </p>

            <ol className="mt-4 space-y-1.5 sm:mt-7 sm:space-y-2.5">
              {layers.map((layer, i) => {
                const thresh = 0.26 + i * 0.09;
                const op = reduced ? 1 : clamp((p - thresh) / 0.08);
                return (
                  <li key={layer.name} className="flex items-center gap-3" style={{ opacity: 0.25 + op * 0.75, transform: `translateX(${(1 - op) * -10}px)`, transition: "opacity .15s, transform .15s" }}>
                    <span className="text-[0.62rem]" style={{ fontFamily: "var(--v2-mono)", color: DATUM }}>L{i + 1}</span>
                    <span className="h-px w-5" style={{ background: op > 0.5 ? DATUM : LINE }} />
                    <span className="text-sm" style={{ fontFamily: "var(--v2-mono)", color: TEXT }}>{layer.name}</span>
                  </li>
                );
              })}
            </ol>

            <div className="mt-5 flex flex-col items-start gap-2 sm:mt-8">
              <a href="#configurator" className="inline-flex min-h-[48px] items-center rounded-full px-7 text-[0.76rem] uppercase tracking-[0.15em]" style={{ fontFamily: "var(--v2-mono)", background: TEXT, color: "#141009" }}>
                Build your set →
              </a>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="text-[0.66rem] uppercase tracking-[0.14em]" style={{ fontFamily: "var(--v2-mono)", color: SUB }}>
                or ask about the build on WhatsApp →
              </a>
            </div>
          </div>

          {/* the scroll-scrubbed assembly */}
          <div className="order-1 lg:order-2">
            <div className="relative aspect-video overflow-hidden rounded-2xl" style={{ boxShadow: "0 50px 110px -50px #000" }}>
              <canvas ref={canvasRef} className="h-full w-full" aria-label="MATNESS five-layer mat assembly" />
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="flex items-center gap-2 text-[0.6rem] uppercase tracking-[0.26em]" style={{ fontFamily: "var(--v2-mono)", color: SUB }}>
                <span style={{ width: 5, height: 5, borderRadius: 9999, background: DATUM }} aria-hidden /> Five-layer build
              </span>
              {!reduced && (
                <span className="text-[0.58rem] uppercase tracking-[0.24em]" style={{ fontFamily: "var(--v2-mono)", color: SUB, opacity: clamp(1 - p * 6) }}>↓ scroll to assemble</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
