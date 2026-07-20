"use client";

import { useEffect, useRef, useState } from "react";
import { story, hero } from "@/lib/site";
import WhatsAppButton from "./WhatsAppButton";

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Opacity for a chapter given global scroll progress, fading in/out at its edges. */
function chapterOpacity(p: number, start: number, end: number) {
  if (p < start || p > end) return 0;
  const span = end - start;
  const fade = span * 0.22;
  if (p < start + fade) return (p - start) / fade;
  if (p > end - fade) return (end - p) / fade;
  return 1;
}

export default function ScrollStory() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const tickingRef = useRef(false);
  const lastFrameRef = useRef(-1);

  const [progress, setProgress] = useState(0);
  const [reduced, setReduced] = useState(false);

  // Preload the frame sequence
  useEffect(() => {
    const imgs: HTMLImageElement[] = [];
    for (let i = 1; i <= story.frameCount; i++) {
      const img = new Image();
      img.src = story.framePath(i);
      imgs.push(img);
    }
    imagesRef.current = imgs;
  }, []);

  // Respect reduced-motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);

  // Canvas cover-draw of a single frame
  const drawFrame = (index: number) => {
    const canvas = canvasRef.current;
    const img = imagesRef.current[index];
    if (!canvas || !img || !img.complete || img.naturalWidth === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
  };

  // Size canvas to the stage in device pixels
  const sizeCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    drawFrame(Math.max(lastFrameRef.current, 0));
  };

  useEffect(() => {
    if (reduced) return;

    const update = () => {
      tickingRef.current = false;
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const p = total > 0 ? clamp(-rect.top / total) : 0;

      const frame = Math.round(p * (story.frameCount - 1));
      if (frame !== lastFrameRef.current) {
        lastFrameRef.current = frame;
        drawFrame(frame);
      }
      // Throttle React updates for the copy layer
      setProgress((prev) => (Math.abs(prev - p) > 0.004 ? p : prev));
    };

    const onScrollResize = () => {
      if (!tickingRef.current) {
        tickingRef.current = true;
        requestAnimationFrame(update);
      }
    };

    sizeCanvas();
    update();
    // Draw once frames finish decoding (first paint may precede load)
    imagesRef.current.forEach((img) => {
      img.decode?.().then(() => drawFrame(lastFrameRef.current >= 0 ? lastFrameRef.current : 0)).catch(() => {});
    });

    window.addEventListener("scroll", onScrollResize, { passive: true });
    window.addEventListener("resize", () => {
      sizeCanvas();
      onScrollResize();
    });
    return () => {
      window.removeEventListener("scroll", onScrollResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  // ---- Reduced-motion: static, fully-readable fallback ----
  if (reduced) {
    return (
      <section className="relative overflow-hidden bg-background">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={story.poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" aria-hidden />
        <div className="container-px relative section-y">
          <p className="eyebrow">{story.eyebrow}</p>
          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {story.chapters.map((c) => (
              <div key={c.title}>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{c.kicker}</p>
                <h3 className="mt-2 font-serif text-2xl font-semibold">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // ---- Scroll-scrubbed pinned stage ----
  return (
    <section
      ref={trackRef}
      aria-label="MATNESS product film"
      className="relative h-[340vh] bg-background"
    >
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        {/* Scrubbed frame canvas */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        />
        {/* Cinematic grading for copy legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-background/60" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />
        <div className="absolute inset-0 [box-shadow:inset_0_0_200px_60px_hsl(28_18%_3%_/_0.85)]" />

        {/* Eyebrow + progress rail */}
        <div className="container-px absolute inset-x-0 top-24 sm:top-28">
          <p className="eyebrow">{story.eyebrow}</p>
        </div>

        {/* Copy chapters (cross-fade) */}
        <div className="container-px relative w-full">
          <div className="relative h-[42vh] max-w-xl sm:h-[34vh]">
            {story.chapters.map((c, i) => {
              const op = chapterOpacity(progress, c.start, c.end);
              const last = i === story.chapters.length - 1;
              return (
                <div
                  key={c.title}
                  className="absolute inset-x-0 bottom-0"
                  style={{
                    opacity: op,
                    transform: `translateY(${(1 - op) * 28}px)`,
                    pointerEvents: op > 0.5 ? "auto" : "none",
                    transition: "opacity 0.12s linear, transform 0.12s linear",
                  }}
                  aria-hidden={op < 0.5}
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
                    {c.kicker}
                  </p>
                  <h2 className="mt-3 font-serif text-[2.2rem] font-semibold leading-[1.05] tracking-tightest sm:text-5xl lg:text-6xl">
                    {c.title}
                  </h2>
                  <p className="mt-4 max-w-md text-base leading-relaxed text-foreground/80 sm:text-lg">
                    {c.text}
                  </p>
                  {last && (
                    <div className="mt-6">
                      <WhatsAppButton location="scroll-story" message={hero.quoteMessage}>
                        {hero.primaryCta}
                      </WhatsAppButton>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Progress rail */}
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10">
          <div
            className="h-full bg-gradient-gold"
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        {/* Scroll hint, fades after you start */}
        <div
          className="pointer-events-none absolute bottom-7 left-1/2 -translate-x-1/2 text-[0.7rem] uppercase tracking-[0.3em] text-muted-foreground"
          style={{ opacity: clamp(1 - progress * 8) }}
        >
          Scroll
        </div>
      </div>
    </section>
  );
}
