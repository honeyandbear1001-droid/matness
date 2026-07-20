// src/components/v2/PromoPopup.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import {
  PROMO_CODE,
  PROMO_LABEL,
  PROMO_HEADLINE_DISCOUNT,
  PROMO_LS,
  EMAIL_RE,
} from "@/lib/promo";
import { trackLead } from "@/lib/analytics";
import { BG, SURFACE, TEXT, SUB, LINE, BRASS, ONDARK } from "@/components/v2/theme";

const SHOW_DELAY_MS = 5000;

export default function PromoPopup() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevFocus = useRef<HTMLElement | null>(null);

  useEffect(() => setMounted(true), []);

  // Timing + once-per-visitor guard. Home route only.
  useEffect(() => {
    if (!mounted) return;
    if (pathname !== "/") return;
    if (localStorage.getItem(PROMO_LS.seen) === "1") return;

    const reveal = () => {
      if (localStorage.getItem(PROMO_LS.seen) === "1") return;
      localStorage.setItem(PROMO_LS.seen, "1");
      setOpen(true);
    };
    const timer = window.setTimeout(reveal, SHOW_DELAY_MS);
    const onScroll = () => {
      if (window.scrollY > 200) reveal();
    };
    window.addEventListener("scroll", onScroll, { passive: true, once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [mounted, pathname]);

  const close = () => setOpen(false);

  // Esc, scroll-lock, focus management, and a simple focus trap while open.
  useEffect(() => {
    if (!open) return;
    prevFocus.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    const focusFirst = () =>
      (inputRef.current ?? dialogRef.current)?.focus();
    const raf = requestAnimationFrame(focusFirst);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const nodes = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])'
        );
        if (nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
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
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prevFocus.current?.focus?.();
    };
  }, [open]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError(true);
      return;
    }
    setError(false);
    // Optimistic: reveal + arm immediately; persist in the background.
    localStorage.setItem(PROMO_LS.armed, "1");
    localStorage.setItem(PROMO_LS.email, value);
    setRevealed(true);
    trackLead();
    fetch("/api/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: value }),
    }).catch(() => {
      /* never lose the lead over a failed request — code is already revealed */
    });
  };

  const copy = () => {
    navigator.clipboard?.writeText(PROMO_CODE).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      },
      () => {}
    );
  };

  const shopNow = () => {
    close();
    window.location.hash = "configurator";
  };

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center px-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-heading"
    >
      <div
        className="absolute inset-0"
        style={{ background: "rgba(0,0,0,.72)", backdropFilter: "blur(4px)" }}
        onClick={close}
      />
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-md rounded-2xl p-8 text-center outline-none"
        style={{ background: SURFACE, border: `1px solid ${LINE}`, color: TEXT }}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full transition-colors"
          style={{ border: `1px solid ${LINE}`, color: SUB }}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <p className="text-[0.7rem] uppercase tracking-[0.28em]" style={{ color: BRASS, fontFamily: "var(--font-inter)" }}>
          Welcome to MATNESS
        </p>

        {!revealed ? (
          <>
            <h2 id="promo-heading" className="mt-4 font-serif text-3xl leading-tight" style={{ fontFamily: "var(--font-fraunces)" }}>
              {PROMO_HEADLINE_DISCOUNT} your first order
            </h2>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: SUB }}>
              Experience luxury from the inside out. Sign up for {PROMO_LABEL},
              plus early access to new collections, special releases and
              member-only privileges.
            </p>
            <form onSubmit={submit} className="mt-6" noValidate>
              <input
                ref={inputRef}
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(false);
                }}
                placeholder="Email address"
                aria-label="Email address"
                aria-invalid={error}
                className="w-full rounded-full px-5 py-3 text-sm outline-none"
                style={{ background: BG, border: `1px solid ${error ? BRASS : LINE}`, color: TEXT }}
              />
              {error && (
                <p className="mt-2 text-xs" style={{ color: BRASS }}>
                  Please enter a valid email address.
                </p>
              )}
              <button
                type="submit"
                className="mt-4 w-full rounded-full px-6 py-3 text-[0.72rem] uppercase tracking-[0.18em] transition-transform hover:-translate-y-0.5"
                style={{ background: TEXT, color: ONDARK, fontFamily: "var(--font-inter)" }}
              >
                Unlock My Welcome Gift
              </button>
            </form>
          </>
        ) : (
          <>
            <h2 id="promo-heading" className="mt-4 font-serif text-3xl leading-tight" style={{ fontFamily: "var(--font-fraunces)" }}>
              Your gift is ready.
            </h2>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: SUB }}>
              Use this code at checkout for {PROMO_LABEL}. It&rsquo;s applied
              automatically when you build your set.
            </p>
            <button
              type="button"
              onClick={copy}
              aria-label={`Copy code ${PROMO_CODE}`}
              className="mt-6 flex w-full items-center justify-between rounded-full px-6 py-3"
              style={{ background: BG, border: `1px dashed ${BRASS}`, color: TEXT }}
            >
              <span className="text-lg tracking-[0.22em]" style={{ fontFamily: "var(--font-inter)" }}>
                {PROMO_CODE}
              </span>
              <span className="text-[0.68rem] uppercase tracking-[0.16em]" style={{ color: BRASS, fontFamily: "var(--font-inter)" }}>
                {copied ? "Copied!" : "Copy"}
              </span>
            </button>
            <button
              type="button"
              onClick={shopNow}
              className="mt-4 w-full rounded-full px-6 py-3 text-[0.72rem] uppercase tracking-[0.18em] transition-transform hover:-translate-y-0.5"
              style={{ background: TEXT, color: ONDARK, fontFamily: "var(--font-inter)" }}
            >
              Shop now
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
