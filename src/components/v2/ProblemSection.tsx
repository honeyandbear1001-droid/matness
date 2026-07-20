"use client";

import { useEffect, useRef, useState } from "react";
import { TEXT, SUB, BRASS, DATUM, LINE } from "@/components/v2/theme";
import { problem } from "@/lib/site";

/* The Uncomfortable Truth — PAS hook told calmly: one focused statement, then
 * the pains revealed one at a time (low cognitive load, not a wall of boxes). */
export default function ProblemSection() {
  const listRef = useRef<HTMLOListElement | null>(null);
  const [shown, setShown] = useState(false);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(mq.matches);
    if (mq.matches) { setShown(true); return; }
    const el = listRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setShown(true); io.disconnect(); } },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const mono = { fontFamily: "var(--v2-mono)" } as const;
  const display = { fontFamily: "var(--v2-display)" } as const;

  return (
    <section
      id="problem"
      aria-labelledby="problem-title"
      className="px-5 py-24 sm:px-8 sm:py-32"
      style={{ background: "rgba(20,16,9,0.6)", backdropFilter: "blur(2px)", color: TEXT }}
    >
      {/* The hook — one focused statement, centered */}
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-[0.66rem] uppercase tracking-[0.34em]" style={{ ...mono, color: BRASS }}>
          {problem.eyebrow}
        </p>
        <h2
          id="problem-title"
          className="mx-auto mt-6 max-w-2xl leading-[1.08] tracking-[-0.01em]"
          style={{ ...display, fontSize: "clamp(2.1rem, 5.2vw, 3.4rem)" }}
        >
          {problem.title}
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed sm:text-lg" style={{ color: SUB }}>
          {problem.sub}
        </p>
      </div>

      {/* The pains — a quiet list that reveals one at a time */}
      <ol ref={listRef} className="mx-auto mt-16 max-w-2xl sm:mt-20">
        {problem.pains.map((pain, i) => (
          <li
            key={pain.title}
            className="flex gap-5 py-6"
            style={{
              borderTop: `1px solid ${LINE}`,
              opacity: shown ? 1 : 0,
              transform: shown ? "none" : "translateY(14px)",
              transition: reduce ? "none" : "opacity .6s ease, transform .6s ease",
              transitionDelay: reduce ? "0ms" : `${i * 140}ms`,
            }}
          >
            <span className="mt-1 shrink-0 text-[0.66rem] tracking-[0.15em]" style={{ ...mono, color: DATUM }}>
              0{i + 1}
            </span>
            <div>
              <h3 className="text-lg font-semibold leading-snug sm:text-xl" style={{ color: TEXT }}>
                {pain.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed sm:text-[0.95rem]" style={{ color: SUB }}>
                {pain.desc}
              </p>
            </div>
          </li>
        ))}
      </ol>

      {/* The bridge to the solution */}
      <p
        className="mx-auto mt-16 max-w-2xl text-center leading-snug sm:mt-20"
        style={{ ...display, color: TEXT, fontSize: "clamp(1.4rem, 3.4vw, 1.95rem)" }}
      >
        {problem.closer}
      </p>
    </section>
  );
}
