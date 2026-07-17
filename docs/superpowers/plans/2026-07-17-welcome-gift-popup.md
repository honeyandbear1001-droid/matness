# Welcome Gift Popup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a first-visit "Welcome Gift" popup that captures the visitor's email into a Resend Audience, reveals promo code `MATNESS100` (RM100 off), and auto-applies it at Stripe checkout.

**Architecture:** A client `PromoPopup` component mounted once in the root layout shows a centered modal on the home route after 5s or first scroll (once per visitor via `localStorage`). Submitting a valid email reveals the code and "arms" it in `localStorage`; the cart reads that flag and passes the code name to `/api/checkout`, which maps it server-side to a Stripe promotion-code id and applies it. Email capture goes to a Resend Audience via a new `/api/subscribe` route that safely no-ops when unconfigured.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Tailwind v3, Bun. Stripe Checkout via REST (no SDK), Resend via REST (no SDK).

## Global Constraints

- **No test framework exists in this repo** (scripts are only `dev`/`build`/`start`/`lint`). Adding one is out of scope per the spec. Verification per task = `bunx tsc --noEmit` (typecheck), `bun run lint`, and — for UI/route tasks — a manual browser/curl check. Do NOT invent `vitest`/`jest` steps.
- **Package manager is Bun** (`bun.lock`). Use `bun run <script>` and `bunx <bin>`.
- **No new dependencies.** Reuse the existing REST-over-`fetch` patterns (`src/lib/email.ts`, `src/app/api/checkout/route.ts`).
- **Promo code is exactly `MATNESS100`**; discount label is exactly `RM100 off your first order`.
- **Server never trusts a client-supplied discount.** The browser sends only the code *name*; the real Stripe `promo_...` id lives in `process.env.STRIPE_PROMO_CODE_ID`.
- **Stripe forbids `discounts` + `allow_promotion_codes` in the same session** — they are mutually exclusive.
- **Hydration safety:** never read `localStorage` during render. Gate on a `mounted` state set in `useEffect` (see `src/components/Cart.tsx:35-37`).
- **API routes that touch env-guarded services must be safe no-ops when unconfigured** (mirror `sendEmail()` in `src/lib/email.ts:27-32`).
- Popup shows on the home route (`/`) only; never on `/admin`, `/thank-you`, `/preview*`.
- **Portal CSS-var scoping:** the popup renders via `createPortal(..., document.body)`, which is OUTSIDE `page.tsx`'s wrapper `div` — so the scoped `--v2-mono`/`--v2-body`/`--v2-display` vars do NOT resolve there. Use only vars defined on `<html>`: `--font-inter` (sans) and `--font-fraunces` (serif). Do NOT use `var(--v2-mono)` in the popup.

---

### Task 1: Shared promo constants (`src/lib/promo.ts`)

Client-safe single source of truth consumed by the popup, the cart, and the checkout route. Contains NO secrets.

**Files:**
- Create: `src/lib/promo.ts`

**Interfaces:**
- Produces:
  - `export const PROMO_CODE: "MATNESS100"`
  - `export const PROMO_LABEL: "RM100 off your first order"`
  - `export const PROMO_HEADLINE_DISCOUNT: "RM100 off"`
  - `export const PROMO_LS: { seen: string; armed: string; email: string }`
  - `export const EMAIL_RE: RegExp`

- [ ] **Step 1: Create the file**

```ts
// src/lib/promo.ts
/* Welcome-gift promo — shared, client-safe constants (NO secrets).
 * The real Stripe promotion-code id lives server-side in STRIPE_PROMO_CODE_ID;
 * it is intentionally NOT referenced here. */

/** Customer-facing code shown in the popup and sent (by name only) to checkout. */
export const PROMO_CODE = "MATNESS100";

/** Full discount phrase for body copy. */
export const PROMO_LABEL = "RM100 off your first order";

/** Short discount phrase for the headline / pill. */
export const PROMO_HEADLINE_DISCOUNT = "RM100 off";

/** localStorage keys used to gate the popup and arm the promo. */
export const PROMO_LS = {
  seen: "matness_promo_seen", // "1" once the popup has been shown
  armed: "matness_promo_armed", // "1" once the visitor unlocked the code
  email: "matness_email", // local convenience copy of the captured email
} as const;

/** Pragmatic email check — mirrored server-side in /api/subscribe. */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/promo.ts
git commit -m "feat: shared welcome-gift promo constants"
```

---

### Task 2: `trackLead` analytics helper (`src/lib/analytics.ts`)

Add a funnel event for the email signup, matching the existing helper style (`trackViewContent` etc. at `src/lib/analytics.ts:107-147`). Reuses the file's internal `fbqTrack` / `gtagEvent` helpers.

**Files:**
- Modify: `src/lib/analytics.ts` (append a new exported function)

**Interfaces:**
- Consumes: internal `fbqTrack(event, params)` and `gtagEvent(event, params)` already defined in the file.
- Produces: `export function trackLead(): void`

- [ ] **Step 1: Append the helper at the end of `src/lib/analytics.ts`**

```ts
/**
 * Fire the welcome-gift email-signup lead. Meta "Lead" + GA4 "generate_lead".
 * No PII in params. Safe to call even if analytics isn't configured.
 */
export function trackLead() {
  if (typeof window === "undefined") return;

  fbqTrack("Lead", { content_name: "welcome_gift_popup" });

  gtagEvent("generate_lead", { method: "welcome_gift_popup" });
}
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Lint**

Run: `bun run lint`
Expected: no new warnings/errors for `analytics.ts`.

- [ ] **Step 4: Commit**

```bash
git add src/lib/analytics.ts
git commit -m "feat: trackLead analytics event for welcome-gift signup"
```

---

### Task 3: Email-capture API route (`src/app/api/subscribe/route.ts`) + env doc

Accepts an email and adds it to a Resend Audience. Safe no-op when `RESEND_API_KEY` or `RESEND_AUDIENCE_ID` is unset. Mirrors the key-guard pattern in `src/lib/email.ts:27-56`.

**Files:**
- Create: `src/app/api/subscribe/route.ts`
- Modify: `.env.example` (add `RESEND_AUDIENCE_ID`)

**Interfaces:**
- Consumes: `EMAIL_RE` from `@/lib/promo`.
- Produces: `POST /api/subscribe` — body `{ email: string }` → `200 { ok: true, skipped?: true }` on accept/skip; `400 { error }` on malformed email.

- [ ] **Step 1: Create the route**

```ts
// src/app/api/subscribe/route.ts
import { NextResponse } from "next/server";
import { EMAIL_RE } from "@/lib/promo";

export const runtime = "nodejs";

/**
 * Welcome-gift email capture → Resend Audience.
 * Safe no-op when RESEND_API_KEY / RESEND_AUDIENCE_ID are unset: logs and
 * returns ok so the popup reveal is never blocked. A malformed email is the
 * only case that 400s.
 */
export async function POST(req: Request) {
  let email = "";
  try {
    const body = (await req.json()) as { email?: unknown };
    email = typeof body.email === "string" ? body.email.trim() : "";
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }

  const key = process.env.RESEND_API_KEY;
  const audienceId = process.env.RESEND_AUDIENCE_ID;
  if (!key || !audienceId) {
    console.log("[subscribe] Resend not configured — skipped:", email);
    return NextResponse.json({ ok: true, skipped: true });
  }

  try {
    const res = await fetch(
      `https://api.resend.com/audiences/${audienceId}/contacts`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, unsubscribed: false }),
      }
    );
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      // "already exists" (409/422) is a success from our POV — the lead is captured.
      if (res.status === 409 || res.status === 422) {
        return NextResponse.json({ ok: true });
      }
      console.error("[subscribe] Resend add-contact failed", res.status, detail);
      // Best-effort: never fail the popup over an infra hiccup.
      return NextResponse.json({ ok: true, skipped: true });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[subscribe] network error", e);
    return NextResponse.json({ ok: true, skipped: true });
  }
}
```

- [ ] **Step 2: Document the env var — append to `.env.example`**

```
# Resend Audience id for the welcome-gift email capture (optional).
# Create in Resend → Audiences. When unset, signups are logged but not stored.
RESEND_AUDIENCE_ID=
```

- [ ] **Step 3: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Manual route check (no-op path)**

Run:
```bash
bun run dev   # in a background shell
# then, once it's up:
curl -s -X POST localhost:3000/api/subscribe -H 'Content-Type: application/json' -d '{"email":"test@example.com"}'
curl -s -X POST localhost:3000/api/subscribe -H 'Content-Type: application/json' -d '{"email":"nope"}' -o /dev/null -w '%{http_code}\n'
```
Expected: first returns `{"ok":true,"skipped":true}` (Resend unset locally) and the dev log prints `[subscribe] Resend not configured — skipped: test@example.com`; second prints `400`.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/subscribe/route.ts .env.example
git commit -m "feat: /api/subscribe adds welcome-gift emails to Resend Audience"
```

---

### Task 4: The popup component + mount (`src/components/v2/PromoPopup.tsx`, `src/app/layout.tsx`)

The centered modal: timing/guard, email form → reveal, click-to-copy, "Shop now" CTA, accessibility. Mounted once in the root layout.

**Files:**
- Create: `src/components/v2/PromoPopup.tsx`
- Modify: `src/app/layout.tsx` (render `<PromoPopup />` inside `<body>`)

**Interfaces:**
- Consumes: `PROMO_CODE`, `PROMO_LABEL`, `PROMO_HEADLINE_DISCOUNT`, `PROMO_LS`, `EMAIL_RE` from `@/lib/promo`; `trackLead` from `@/lib/analytics`; theme tokens `BG, SURFACE, TEXT, SUB, LINE, BRASS, ONDARK` from `@/components/v2/theme`; `POST /api/subscribe`.
- Produces: `export default function PromoPopup(): JSX.Element | null`

- [ ] **Step 1: Create the component**

```tsx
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
```

- [ ] **Step 2: Mount in the root layout**

In `src/app/layout.tsx`, add the import near the other imports (after line 5):

```tsx
import PromoPopup from "@/components/v2/PromoPopup";
```

Then render it inside `<body>`, immediately after `{children}` (currently `src/app/layout.tsx:71`):

```tsx
      <body>
        {children}
        <PromoPopup />
```

(Leave the analytics `<Script>` blocks below it unchanged.)

- [ ] **Step 3: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Lint**

Run: `bun run lint`
Expected: no new errors. (If lint flags the `&rsquo;` entity or apostrophes, keep the escaped entities as written.)

- [ ] **Step 5: Manual browser check**

Run `bun run dev`, open `http://localhost:3000/` in a fresh browser profile (or clear `localStorage`). Verify:
- Modal appears after ~5s or after scrolling ~200px, whichever first.
- Invalid email → inline error; valid email → reveal state with `MATNESS100` pill.
- "Copy" shows "Copied!"; "Shop now" closes the modal and jumps to the configurator.
- Reload → modal does NOT reappear (`localStorage.matness_promo_seen==="1"`).
- Navigate to `/admin` and `/thank-you` in a fresh profile → modal never shows.
- Esc, the × button, and backdrop click all close it.

- [ ] **Step 6: Commit**

```bash
git add src/components/v2/PromoPopup.tsx src/app/layout.tsx
git commit -m "feat: first-visit welcome-gift popup with email capture + code reveal"
```

---

### Task 5: Arm the promo through checkout (`src/components/Cart.tsx`, `src/app/api/checkout/route.ts`) + env doc

Cart passes the armed code name to `/api/checkout`; the route maps it to the server-held Stripe promotion-code id and applies the discount (or enables typing as fallback).

**Files:**
- Modify: `src/components/Cart.tsx` (add `promo` to the checkout POST body)
- Modify: `src/app/api/checkout/route.ts` (accept `promo`, apply Stripe discount)
- Modify: `.env.example` (add `STRIPE_PROMO_CODE_ID`)

**Interfaces:**
- Consumes: `PROMO_CODE`, `PROMO_LS` from `@/lib/promo`.
- Produces: checkout request body gains optional `promo?: string`; when it equals `PROMO_CODE`, the Stripe session applies `discounts[0][promotion_code]` (if `STRIPE_PROMO_CODE_ID` set) or `allow_promotion_codes=true` (fallback).

- [ ] **Step 1: Cart — import the promo constants**

In `src/components/Cart.tsx`, add to the imports (after line 11):

```tsx
import { PROMO_CODE, PROMO_LS } from "@/lib/promo";
```

- [ ] **Step 2: Cart — read the armed flag and add `promo` to the POST body**

In the `checkout` function (`src/components/Cart.tsx:43-69`), just inside the `try` block, before `const idempotencyKey = ...` (line 53), add:

```tsx
      const promo =
        localStorage.getItem(PROMO_LS.armed) === "1" ? PROMO_CODE : undefined;
```

Then add `promo` to the JSON body — change the `body: JSON.stringify({ currency, idempotencyKey, items: ... })` (line 56) so the object also includes `promo`:

```tsx
        body: JSON.stringify({ currency, idempotencyKey, promo, items: items.map((i) => ({
          material: i.meta.material, carType: i.meta.carType, layer: i.meta.layer,
          coverage: i.meta.coverage, vehicle: i.meta.vehicle, name: i.name, qty: i.qty,
          colour: i.meta.colour, colourCode: i.meta.colourCode, image: i.meta.image,
        })) }),
```

(Reading `localStorage` inside the click handler is safe — it runs on user interaction, not during render, so there's no hydration concern.)

- [ ] **Step 3: Checkout route — import the promo code name**

In `src/app/api/checkout/route.ts`, add to the imports from local libs (after line 12, the `WHATSAPP_NUMBER` import):

```ts
import { PROMO_CODE } from "@/lib/promo";
```

- [ ] **Step 4: Checkout route — accept `promo` in the body type**

Extend the body type in `POST` (`src/app/api/checkout/route.ts:54-58`) to include `promo`:

```ts
  let body: {
    items?: IncomingItem[];
    currency?: CurrencyCode;
    idempotencyKey?: string;
    promo?: string;
  };
```

- [ ] **Step 5: Checkout route — apply the discount**

Inside the `if (sk) { ... }` block, after the `expires_at` line (`src/app/api/checkout/route.ts:110`) and before the payment-methods comment, add:

```ts
    // Welcome-gift promo. The client sends only the code NAME; the real Stripe
    // promotion-code id lives server-side, so a tampered request can't inject a
    // bigger discount. Stripe forbids `discounts` + `allow_promotion_codes`
    // together, so these are mutually exclusive.
    const promoId = process.env.STRIPE_PROMO_CODE_ID;
    if (promoId && body.promo === PROMO_CODE) {
      params.set("discounts[0][promotion_code]", promoId); // auto-apply, no typing
    } else {
      params.set("allow_promotion_codes", "true"); // buyer can type MATNESS100
    }
```

- [ ] **Step 6: Document the env var — append to `.env.example`**

```
# Welcome-gift promo — RM100 off (MATNESS100). Optional.
# The promotion_code id (promo_...) from Stripe → Product catalog → Coupons.
# When set, MATNESS100 auto-applies at checkout; when unset, buyers type it.
STRIPE_PROMO_CODE_ID=
```

- [ ] **Step 7: Typecheck + lint**

Run: `bunx tsc --noEmit && bun run lint`
Expected: no errors.

- [ ] **Step 8: Manual check — body carries the promo**

With `bun run dev` running and Stripe keys unset locally (WhatsApp-fallback mode), the checkout route returns `{ mode: "whatsapp" }`, so the Stripe branch isn't exercised locally. Verify the wiring instead:
- In the browser, complete a build → add to cart. In DevTools console run `localStorage.setItem("matness_promo_armed","1")`, then click Checkout.
- In the Network tab, confirm the `POST /api/checkout` request body includes `"promo":"MATNESS100"`.
- Confirm the response is still a valid `{ whatsappUrl, mode: "whatsapp" }` (no regression) — the promo is simply ignored without Stripe keys, as designed.
- Reasoning check for the Stripe path: with `STRIPE_SECRET_KEY` + `STRIPE_PROMO_CODE_ID` set, the session params would carry `discounts[0][promotion_code]`; with the id unset, `allow_promotion_codes=true`. (Full Stripe verification happens in staging with real keys.)

- [ ] **Step 9: Build**

Run: `bun run build`
Expected: build succeeds (validates the whole app compiles with all changes).

- [ ] **Step 10: Commit**

```bash
git add src/components/Cart.tsx src/app/api/checkout/route.ts .env.example
git commit -m "feat: auto-apply MATNESS100 at checkout when the welcome gift is armed"
```

---

## Self-Review Notes

- **Spec coverage:** promo constants (T1); analytics lead event (T2); Resend Audience capture + no-op (T3); popup component/mount/timing/guard/a11y/reveal/copy/CTA (T4); cart arms promo + checkout auto-apply + mutual-exclusion + env docs + graceful degradation (T5). Welcome email, admin UI, double opt-in, non-home routes = out of scope per spec (not planned).
- **No test framework:** verification uses `tsc`/`lint`/`build`/manual per Global Constraints — intentional, not a placeholder gap.
- **Type consistency:** `PROMO_CODE`, `PROMO_LS.armed`, `PROMO_LABEL`, `PROMO_HEADLINE_DISCOUNT`, `EMAIL_RE`, `trackLead()` names are identical across T1→T5. Body field `promo` matches between Cart (T5 s2) and checkout route (T5 s4-5).
- **Env graceful degradation:** T3 (Resend unset → skip) and T5 (STRIPE_PROMO_CODE_ID unset → allow typing) both no-op safely.
```
