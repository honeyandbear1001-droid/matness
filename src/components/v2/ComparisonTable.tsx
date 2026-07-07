"use client";

import { BG2, SURFACE2, TEXT, SUB, BRASS, DATUM, LINE } from "@/components/v2/theme";
import { comparison } from "@/lib/site";

const mono = { fontFamily: "var(--v2-mono)" } as const;

function CrossMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="block shrink-0">
      <circle cx="9" cy="9" r="8" fill="none" stroke={SUB} strokeWidth="1" opacity="0.5" />
      <path d="M6 6l6 6M12 6l-6 6" stroke={SUB} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

function CheckMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="block shrink-0">
      <circle cx="9" cy="9" r="8" fill="none" stroke={BRASS} strokeWidth="1" />
      <path d="M5 9.3l2.8 2.7L13 6.7" fill="none" stroke={BRASS} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ComparisonTable() {
  return (
    <section
      id="why-matness"
      className="px-5 py-20 sm:px-8 sm:py-28"
      style={{ background: "rgba(18,14,8,0.9)", backdropFilter: "blur(6px)", color: TEXT, borderTop: `1px solid ${LINE}` }}
    >
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[0.7rem] uppercase tracking-[0.3em]" style={{ ...mono, color: BRASS }}>
            {comparison.eyebrow}
          </p>
          <span className="mx-auto mt-4 block h-px w-12" style={{ background: DATUM }} aria-hidden="true" />
          <h2 className="mt-5 leading-[1.05]" style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(2rem, 5vw, 3.4rem)" }}>
            {comparison.title}
          </h2>
          <p className="mt-5 text-base leading-relaxed sm:text-lg" style={{ color: SUB }}>
            {comparison.sub}
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 sm:gap-5">
          {comparison.rows.map((row) => (
            <div key={row.matness} className="overflow-hidden rounded-2xl" style={{ border: `1px solid ${LINE}` }}>
              <div className="flex items-center gap-3 px-5 py-4" style={{ background: BG2 }}>
                <CrossMark />
                <p className="text-sm leading-snug" style={{ color: SUB, textDecoration: "line-through", textDecorationColor: `${SUB}66` }}>
                  {row.others}
                </p>
              </div>
              <div className="flex items-center gap-3 px-5 py-4" style={{ background: SURFACE2, borderTop: `1px solid ${BRASS}40` }}>
                <CheckMark />
                <p className="text-sm font-semibold leading-snug" style={{ color: TEXT }}>
                  {row.matness}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
