# Welcome Gift Popup — Design

**Date:** 2026-07-17
**Branch:** `feat/full-media-integration`
**Status:** Approved design, ready for implementation plan

## Summary

A first-visit "Welcome Gift" popup for the MATNESS landing page. It captures the
visitor's email into a Resend Audience, reveals the promo code **`MATNESS100`**
(RM100 off first purchase), and arms that code so it **auto-applies** at Stripe
checkout — the buyer never has to type it.

This mirrors the founder's (Jessie's) intended copy:

> Welcome to MATNESS. Experience luxury from the inside out. Sign up today and
> receive RM100 off your first purchase, plus exclusive access to new
> collections, special releases and member-only privileges.

## Flow

```
First visit (home "/" only)
  → 5s elapsed OR first meaningful scroll (whichever first)
  → centered modal fades in over dimmed backdrop
    → visitor enters email → clicks "Unlock My Welcome Gift"
      → email POSTed to /api/subscribe (background, non-blocking)
      → modal transitions to REVEAL state: MATNESS100 (click-to-copy) + arm promo
      → primary CTA "Shop now" closes modal + smooth-scrolls to #configurator
  → later, at checkout, RM100 auto-applies via Stripe `discounts`
```

The popup is shown **once per visitor**, guarded by `localStorage`.

## Decisions (locked)

| Decision | Choice |
|---|---|
| Popup style | Delayed centered modal (5s / first scroll), once per visitor |
| Email gate | **Required** — must enter a valid email to reveal the code (matches Jessie's copy). The whole popup is still dismissible (×/Esc/backdrop) without a code. |
| Email storage | **Resend Audience** (reuses existing Resend REST integration) |
| Code delivery | **Reveal in modal only** + auto-arm. No welcome email. |
| Redemption | **Auto-apply** via Stripe `discounts[0][promotion_code]`, with `allow_promotion_codes` typing as fallback |
| CTA | "Shop now" → scroll to `#configurator`; promo already armed for checkout |

## Components

### New: `src/lib/promo.ts` (client-safe constants — NO secrets)

Single source of truth shared by the popup and the cart:

```ts
export const PROMO_CODE = "MATNESS100";
export const PROMO_LABEL = "RM100 off your first order";
export const PROMO_LS = {
  seen: "matness_promo_seen",    // "1" once the popup has been shown
  armed: "matness_promo_armed",  // "1" once the visitor unlocked the code
  email: "matness_email",        // the captured email (local convenience copy)
} as const;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
```

The real Stripe promotion-code ID is **never** in this file — it lives server-side
in an env var (see checkout edit).

### New: `src/components/v2/PromoPopup.tsx` (client component)

- Mounted once in `src/app/layout.tsx` (renders `null` on the server / until timing fires).
- **Route guard:** only renders on the home path (`/`). Skips `/admin`, `/thank-you`,
  `/preview*` via `usePathname()`.
- **Trigger:** on mount (client), if `localStorage[seen] !== "1"` and not already armed,
  arm a 5s timer AND a one-shot scroll listener; first to fire opens the modal and sets
  `seen = "1"`.
- **Two internal states:**
  1. **Form** — headline, subcopy (luxury/member framing), email input, "Unlock My
     Welcome Gift" button. Inline validation using `EMAIL_RE`. Empty/invalid → inline
     error, no submit.
  2. **Reveal** — success line, the `MATNESS100` pill (click-to-copy, "Copied!"
     feedback via Clipboard API with a text-selection fallback), the RM100 line, and
     primary CTA "Shop now".
- **On submit (valid email):** optimistically transition to Reveal immediately, write
  `armed = "1"` and `email`, then fire `POST /api/subscribe` in the background. If the
  request fails, the reveal still stands (never lose the lead) — failure is logged only.
- **Accessibility:** `role="dialog"`, `aria-modal="true"`, labelled by the heading;
  focus moves into the modal on open and is trapped; Esc, backdrop click, and × all
  close; focus is restored to the previously-focused element on close;
  `prefers-reduced-motion` disables the fade/scale animation.
- **Styling:** dark-luxe v2 aesthetic, reusing the color/typography tokens and the
  portal + dimmed-backdrop pattern already used in `src/components/Cart.tsx`.
- **Analytics:** on reveal, fire `gtag('event', 'generate_lead', {...})` (guarded by
  `window.gtag`) and Meta `fbq('track', 'Lead')` (guarded by `window.fbq`), matching the
  existing funnel-event style. No PII in event params.

### New: `src/app/api/subscribe/route.ts` (`runtime = "nodejs"`)

- `POST { email }` → validate with the same regex server-side (400 on invalid).
- Add the contact to the Resend Audience:
  `POST https://api.resend.com/audiences/{RESEND_AUDIENCE_ID}/contacts`
  with `Authorization: Bearer ${RESEND_API_KEY}`, body `{ email, unsubscribed: false }`.
  Follows the exact key-guard pattern of `sendEmail()` in `src/lib/email.ts`.
- **Safe no-op:** if `RESEND_API_KEY` or `RESEND_AUDIENCE_ID` is unset, log
  `[subscribe] … skipped` and return `{ ok: true, skipped: true }` so the popup reveal
  is never blocked. Also treat a Resend "already exists" response as success.
- Never throws to the client for infra issues — returns `{ ok: true }` best-effort;
  only a genuinely malformed email returns 400.

## Edits

### `src/components/Cart.tsx`

In the existing `checkout()` function, before the `fetch("/api/checkout")`, read the
armed flag and include the promo in the POST body:

```ts
const promo =
  typeof window !== "undefined" &&
  localStorage.getItem(PROMO_LS.armed) === "1"
    ? PROMO_CODE
    : undefined;
// ...existing body, with `promo` added:
body: JSON.stringify({ currency, idempotencyKey, promo, items: [...] })
```

No other cart behavior changes.

### `src/app/api/checkout/route.ts`

1. Extend the request body type with `promo?: string`.
2. After the Stripe params are built (inside the `if (sk)` block), before the fetch.
   **Stripe forbids sending `discounts` and `allow_promotion_codes` in the same
   session**, so they are mutually exclusive: auto-apply when the id is configured,
   otherwise allow typing. The client only sends the *code name*; the real Stripe
   promotion-code id lives server-side, so a tampered request can't inject a bigger
   discount.

```ts
const promoId = process.env.STRIPE_PROMO_CODE_ID;
if (promoId && body.promo === PROMO_CODE) {
  params.set("discounts[0][promotion_code]", promoId); // auto-apply, no typing
} else {
  params.set("allow_promotion_codes", "true"); // buyer can type MATNESS100
}
```

3. Import `PROMO_CODE` from `@/lib/promo`.

### `.env.example`

Document the two new (optional) vars with comments:

```
# Welcome-gift promo — RM100 off (MATNESS100). Optional.
# The promotion_code id (promo_...) from Stripe → Product catalog → Coupons.
# When set, MATNESS100 auto-applies at checkout; when unset, buyers type it.
STRIPE_PROMO_CODE_ID=

# Resend Audience id for the welcome-gift email capture. Optional.
# Create in Resend → Audiences. When unset, signups are logged but not stored.
RESEND_AUDIENCE_ID=
```

## Graceful degradation

Nothing blocks shipping if the external IDs aren't set yet:

| Missing env | Behavior |
|---|---|
| `STRIPE_PROMO_CODE_ID` unset | Checkout enables `allow_promotion_codes`; buyer types `MATNESS100` on the Stripe page. Still discounted. |
| `RESEND_AUDIENCE_ID` / `RESEND_API_KEY` unset | Email isn't persisted, but the code still reveals. Skip is logged for later backfill. |
| `STRIPE_SECRET_KEY` unset (current prod) | Existing WhatsApp-fallback checkout is unchanged; promo simply isn't applied (no Stripe session to apply it to). |

## Security notes

- The browser never sends a discount amount or a Stripe id — only the literal code
  name `MATNESS100`. The server maps that name → the env-held `promo_...` id. A tampered
  request can at most (re)apply the same RM100 promo, never invent a larger one.
- Pricing remains fully server-recomputed (unchanged) — the discount is applied by
  Stripe on top of authoritative line-item amounts.
- Email is validated on both client and server. No PII is sent to analytics.

## Out of scope (YAGNI)

- Welcome email template (explicitly declined — reveal in modal only).
- Double opt-in / unsubscribe management beyond Resend's built-in handling.
- Admin UI for the subscriber list (managed in the Resend dashboard).
- Showing the popup on non-home routes.
- Per-visitor server-side dedupe of the promo (Stripe's own single-use / first-order
  coupon rules govern redemption limits).

## Testing

- **Popup timing/guard:** first visit shows after 5s or first scroll; reload does not
  re-show (localStorage `seen`); not shown on `/admin`, `/thank-you`, `/preview*`.
- **Email validation:** empty and malformed emails blocked (client + `/api/subscribe`
  returns 400); valid email transitions to reveal.
- **Subscribe no-op:** with Resend envs unset, `/api/subscribe` returns
  `{ ok: true, skipped: true }` and the reveal still happens.
- **Arm → checkout:** after unlocking, `localStorage[armed]==="1"`; the cart POST
  includes `promo:"MATNESS100"`; with `STRIPE_PROMO_CODE_ID` set the session carries
  `discounts[0][promotion_code]`; unset → `allow_promotion_codes=true`.
- **Accessibility:** focus trap, Esc/backdrop/× close, focus restoration, reduced-motion.
- **Regression:** checkout without an armed promo behaves exactly as today.
```
