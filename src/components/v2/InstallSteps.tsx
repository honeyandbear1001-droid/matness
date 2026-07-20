"use client";

import { useState } from "react";
import Image from "next/image";
import { TEXT, SUB, BRASS, DATUM, LINE, ONLIGHT } from "@/components/v2/theme";
import { installSteps } from "@/lib/site";

const mono = { fontFamily: "var(--v2-mono)" } as const;

export default function InstallSteps() {
  const [tab, setTab] = useState<"front" | "rear">("front");
  const active = installSteps[tab];

  return (
    <section
      id="install"
      className="px-5 py-20 sm:px-8 sm:py-28"
      style={{ background: "rgba(27,20,14,0.58)", backdropFilter: "blur(2px)", color: TEXT, borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}
    >
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[0.7rem] uppercase tracking-[0.3em]" style={{ ...mono, color: BRASS }}>
            {installSteps.eyebrow}
          </p>
          <span className="mx-auto mt-4 block h-px w-12" style={{ background: DATUM }} aria-hidden="true" />
          <h2 className="mt-5 leading-[1.05]" style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(2rem, 5vw, 3.4rem)" }}>
            {installSteps.title}
          </h2>
          <p className="mt-5 text-base leading-relaxed sm:text-lg" style={{ color: SUB }}>
            {installSteps.sub}
          </p>
        </div>

        <div className="mt-10 flex justify-center">
          <div className="inline-flex overflow-hidden rounded-full" style={{ border: `1px solid ${LINE}` }} role="tablist" aria-label="Installation area">
            {(["front", "rear"] as const).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className="px-5 py-2.5 text-[0.72rem] uppercase tracking-widest"
                style={{ ...mono, background: tab === key ? TEXT : "transparent", color: tab === key ? ONLIGHT : SUB }}
              >
                {installSteps[key].label}
              </button>
            ))}
          </div>
        </div>

        <ol className="mt-10 grid grid-cols-2 gap-4 sm:mt-12 sm:grid-cols-4 sm:gap-6">
          {active.steps.map((s, i) => (
            <li key={s.image}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl" style={{ border: `1px solid ${LINE}` }}>
                <Image src={s.image} alt={s.title} fill sizes="(min-width:1024px) 22vw, 45vw" className="object-cover" />
                <span
                  className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full text-[0.7rem]"
                  style={{ ...mono, background: BRASS, color: "#1B1410" }}
                >
                  {i + 1}
                </span>
              </div>
              <p className="mt-3 text-sm font-semibold leading-snug" style={{ color: TEXT }}>{s.title}</p>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: SUB }}>{s.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
