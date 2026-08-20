"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { WHATSAPP_NUMBER, site } from "@/lib/site";
import { trackWhatsAppClick } from "@/lib/analytics";
import { BG, TEXT, SUB, BRASS, LINE, ONDARK, ONLIGHT } from "./theme";
import { useSwatch } from "./SwatchProvider";

const LINKS = [
  { href: "#configurator", label: "Build & Buy" },
  { href: "#lookbook", label: "The Cars" },
  { href: "#atelier", label: "Atelier" },
  { href: "#faq", label: "FAQ" },
];

/* Mobile hamburger → full-screen menu. Portaled to <body> because the header's
 * backdrop-blur would otherwise trap this fixed overlay inside the header strip. */
export default function MobileNav() {
  const { colour } = useSwatch();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Hi MATNESS! I'd like a quote for custom leather mats. My vehicle is: "
  )}`;
  const mono = { fontFamily: "var(--v2-mono)" };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full md:hidden"
        style={{ border: `1px solid ${LINE}`, color: TEXT }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
      </button>

      {mounted && open && createPortal(
        <div className="mn-in fixed inset-0 z-[80] flex flex-col md:hidden" role="dialog" aria-modal="true" aria-label="Menu" style={{ background: BG, color: TEXT }}>
          <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: `1px solid ${LINE}` }}>
            <a href="#top" onClick={() => setOpen(false)} aria-label="MATNESS home">
              <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-9 w-auto" />
            </a>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="flex h-10 w-10 items-center justify-center rounded-full" style={{ border: `1px solid ${LINE}`, color: TEXT }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>

          <nav className="flex flex-col px-6 pt-4">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="py-[1.15rem]"
                style={{ borderBottom: `1px solid ${LINE}`, fontFamily: "var(--v2-display)", fontSize: "1.85rem", lineHeight: 1.1, color: TEXT }}
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="px-6 pt-8">
            <a
              href="#configurator"
              onClick={() => setOpen(false)}
              className="flex min-h-[54px] w-full items-center justify-center rounded-full text-[0.8rem] uppercase tracking-[0.15em]"
              style={{ ...mono, background: colour.hex, color: colour.dark ? ONDARK : ONLIGHT }}
            >
              Build &amp; see your price →
            </a>
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => { trackWhatsAppClick("mobile-menu"); setOpen(false); }}
              className="mt-4 flex items-center justify-center text-[0.78rem] uppercase tracking-[0.14em]"
              style={{ ...mono, color: SUB }}
            >
              Free quote on WhatsApp →
            </a>
          </div>

          <div className="mt-auto px-6 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-10 text-[0.72rem] leading-relaxed" style={{ ...mono, color: SUB }}>
            <a href={`tel:${site.phoneDisplay.replace(/\s/g, "")}`} className="block transition-colors" style={{ color: BRASS }}>{site.phoneDisplay}</a>
            {site.emailReachable && (
              <a href={`mailto:${site.email}`} className="mt-1 block">{site.email}</a>
            )}
            <p className="mt-3">Designed in Singapore · delivered worldwide</p>
          </div>

          <style>{`.mn-in{animation:mnFade .22s ease}@keyframes mnFade{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.mn-in{animation:none}}`}</style>
        </div>,
        document.body
      )}
    </>
  );
}
