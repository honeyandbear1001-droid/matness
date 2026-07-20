"use client";

import { useEffect, useRef } from "react";

/* ============================================================================
 *  CINEMATIC BACKDROP — a single fixed canvas that scrubs ONE film across the
 *  ENTIRE page scroll (top → bottom). Content sections layer over it; some are
 *  transparent (the film breathes through as cinematic "acts"), others solid.
 *
 *  Placeholder = the /story frames. When the Higgsfield 3D render lands, run
 *  scripts/extract-story-frames.sh over it into /public/story and bump count.
 *  Canvas frame-scrub = smooth + identical on mobile and desktop.
 * ========================================================================== */
export default function CinematicBackdrop({
  frameCount = 139,
  path = (i: number) => `/story/frame-${String(i).padStart(3, "0")}.jpg`,
}: {
  frameCount?: number;
  path?: (i: number) => string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgs = useRef<HTMLImageElement[]>([]);
  const last = useRef(-1);

  useEffect(() => {
    const arr: HTMLImageElement[] = [];
    for (let i = 1; i <= frameCount; i++) {
      const im = new Image();
      im.src = path(i);
      arr.push(im);
    }
    imgs.current = arr;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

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
      const w = document.documentElement.clientWidth || window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      last.current = -1; // force a redraw at the new size
    };

    // Continuous rAF loop. iOS Safari throttles/withholds scroll events during
    // momentum scrolling, so a scroll-event-driven scrub stalls on mobile — but
    // scrollY itself updates every frame, so a rAF poll is reliable everywhere.
    // Idle frames only read scrollY (cheap, no layout); layout/resize work is
    // gated behind a dirty flag so we don't thrash layout 60×/s when still.
    let rafId = 0;
    let lastScroll = -1;
    let dirty = true;
    const markDirty = () => { dirty = true; };
    const tick = () => {
      if (dirty) { dirty = false; size(); }
      const y = window.scrollY || window.pageYOffset || 0;
      if (y !== lastScroll || last.current < 0) {
        lastScroll = y;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        const idx = Math.round(p * (frameCount - 1));
        if (idx !== last.current) { last.current = idx; draw(idx); }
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
  }, [frameCount, path]);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
      <canvas ref={canvasRef} className="h-full w-full" />
      {/* light cinematic grade — the film is the site-wide background; content sits
          on translucent glass panels, so keep this subtle and let the film read. */}
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(20,16,9,0.3), rgba(20,16,9,0.1) 45%, rgba(20,16,9,0.45))" }} />
      {/* mobile: dim the film further so text reads calm over it (desktop stays vibrant) */}
      <div className="absolute inset-0 sm:hidden" style={{ background: "rgba(20,16,9,0.5)" }} />
      <div className="absolute inset-0" style={{ boxShadow: "inset 0 0 200px 80px rgba(15,11,6,0.6)" }} />
    </div>
  );
}
