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
