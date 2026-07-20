"use client";

import { useEffect, useState } from "react";
import { ONDARK, ONLIGHT } from "./theme";
import { useSwatch } from "./SwatchProvider";

/* Mobile-only: a single calm "Build" pill (WhatsApp lives in the floating bubble).
 * Appears after the hero, hides while the configurator — which has its own live
 * price + Buy bar — is on screen, so the bottom never stacks. */
export default function StickyActionBar() {
  const { colour } = useSwatch();
  const [shown, setShown] = useState(false);
  const [configIn, setConfigIn] = useState(false);

  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 0.9);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const el = document.getElementById("configurator");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setConfigIn(e.isIntersecting), { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const visible = shown && !configIn;

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[calc(0.9rem+env(safe-area-inset-bottom))] transition-all duration-300 lg:hidden ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
      }`}
    >
      <a
        href="#configurator"
        className="pointer-events-auto inline-flex min-h-[50px] items-center rounded-full px-8 text-[0.74rem] uppercase tracking-[0.14em]"
        style={{
          fontFamily: "var(--v2-mono)",
          background: colour.hex,
          color: colour.dark ? ONDARK : ONLIGHT,
          boxShadow: `0 14px 34px -12px ${colour.hex}, 0 0 0 1px rgba(255,255,255,.08)`,
          transition: "background .4s",
        }}
      >
        Build &amp; see your price →
      </a>
    </div>
  );
}
