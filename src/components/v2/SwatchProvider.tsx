"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { COLOURS, BG, TEXT, SUB, type V2Colour } from "./theme";

type Ctx = { index: number; setIndex: (i: number) => void; colour: V2Colour };

const SwatchCtx = createContext<Ctx | null>(null);
const KEY = "matness_swatch";

export function SwatchProvider({ children }: { children: React.ReactNode }) {
  const [index, setIndex] = useState(0);

  // Hydrate the chosen leather from a previous visit.
  useEffect(() => {
    const saved = Number(localStorage.getItem(KEY));
    if (Number.isInteger(saved) && saved >= 0 && saved < COLOURS.length) setIndex(saved);
  }, []);
  useEffect(() => {
    localStorage.setItem(KEY, String(index));
  }, [index]);

  return (
    <SwatchCtx.Provider value={{ index, setIndex, colour: COLOURS[index] }}>
      {children}
    </SwatchCtx.Provider>
  );
}

const FALLBACK: Ctx = { index: 0, setIndex: () => {}, colour: COLOURS[0] };

export function useSwatch(): Ctx {
  // Returns a safe default when used outside a provider (e.g. the cart on /build),
  // so the component never crashes.
  return useContext(SwatchCtx) ?? FALLBACK;
}

/** Reusable swatch rail used in the hero + configurator. */
export function SwatchRail({ size = 44 }: { size?: number }) {
  const { index, setIndex, colour } = useSwatch();
  return (
    <div>
      <div className="flex flex-wrap gap-2.5">
        {COLOURS.map((col, i) => (
          <button
            key={col.code}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={col.name}
            aria-pressed={i === index}
            className="rounded-full transition-transform"
            style={{
              width: size,
              height: size,
              background: col.hex,
              boxShadow:
                i === index
                  ? `0 0 0 2px ${BG}, 0 0 0 4px ${TEXT}, inset 0 2px 4px rgba(255,255,255,.18)`
                  : "inset 0 2px 4px rgba(255,255,255,.18), inset 0 -3px 5px rgba(0,0,0,.4)",
              transform: i === index ? "scale(1.1)" : "scale(1)",
            }}
          />
        ))}
      </div>
      <p className="mt-3 text-[0.7rem] uppercase tracking-[0.22em]" style={{ fontFamily: "var(--v2-mono)", color: SUB }}>
        {colour.name} · {colour.code}
      </p>
    </div>
  );
}
