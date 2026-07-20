# Customer Accounts + Order Management — Design

**Date:** 2026-07-20
**Branch:** `feat/full-media-integration`
**Status:** Approved design, ready for implementation plan

## Summary

Add customer accounts (email + password) and a customer-facing order history to
MATNESS, on top of the existing guest-checkout Stripe flow. Buyers can still check
out as a guest with zero friction; an account lets them see past orders, reorder,
and manage their profile. Orders move from "Stripe is the only record" to "a real
`orders` table is the record," which also lets Jessie's `/admin` and the new
customer pages share one source of truth instead of drifting.

This is separate from — and does not change — the already-approved welcome-gift
popup (`2026-07-17-welcome-gift-popup-design.md`), which stays email-only, no
password, ships as designed.

## Scope decisions (locked, from brainstorming)

| Decision | Choice |
|---|---|
| Auth method | Email + password only (no magic link / social login) |
| Popup relationship | Unchanged — email-only lead capture, no account creation there |
| Checkout | Guest checkout stays optional; no auth required to buy |
| Guest → account linking | Auto-link by matching email, both directions |
| Order data backend | New, separate Supabase project (never the legacy dealer/wallet DB) |
| Admin | `/admin` migrates to the new `orders` table (single source of truth) |
| Auth implementation | Official `@supabase/supabase-js` + `@supabase/ssr` (one new dependency, isolated to `src/lib/supabase/`) — everything else stays zero-SDK REST |
| Customer order actions | View list + status, view receipt, reorder, edit profile |

## Architecture

- **New Supabase project**, separate from the legacy `matness.co` backend that
  `src/lib/pricing.ts` reads `pricing_tiers` from read-only. Never write into that
  legacy project (it also holds real `dealers`/`wallet_transactions` data we don't
  own).
- **Auth**: Supabase Auth (email + password), via `@supabase/supabase-js` +
  `@supabase/ssr`, isolated to `src/lib/supabase/`. Sessions in httpOnly cookies
  via the SSR helpers. This is the one new dependency in an otherwise
  zero-SDK-dependency backend — justified because session/refresh/reset-password
  handling is exactly the kind of security-sensitive code better left to a
  maintained library.
- **Everything else** (orders, Stripe, Resend) stays on the existing zero-SDK REST
  pattern (`src/lib/stripe.ts`-style `fetch` helpers), talking to the new
  project's Postgres REST endpoint with the service-role key server-side only.

## Data model (new project)

- `auth.users` — Supabase-managed (email, hashed password, id).
- `profiles` (`id` uuid PK → `auth.users.id`, `name`, `phone`,
  `shipping_address` jsonb) — editable account details beyond what Auth stores.
- `orders`:
  - `id` text PK = Stripe checkout session id (idempotent upsert target)
  - `customer_id` uuid null → `auth.users.id`
  - `guest_email` text
  - `status` text: `processing` / `shipped` / `delivered` / `cancelled`
  - `amount_total_cents`, `currency`
  - `items` jsonb — line-item snapshot (no separate `order_items` table; nothing
    in scope needs per-line-item edits, so normalizing would be pure overhead)
  - `shipping` jsonb
  - `promo_code` text null
  - `stripe_payment_intent_id`
  - `ship_carrier`, `ship_tracking`, `ship_tracking_url`
  - `created_at`, `shipped_at`, `confirmation_email_at`
- **RLS**: default-deny. Only the service-role key (used exclusively server-side
  in API routes/webhook) reads or writes. No anon/client-side Supabase calls —
  every read is mediated by our own Next.js route handlers, same trust boundary
  the app already uses elsewhere.

## Auth routes & flows

- `/account/signup`, `/account/login`, `/account/forgot-password`,
  `/account/reset-password` — standard Supabase Auth email+password + recovery.
- `/account/profile` — edit name/phone/shipping address (`profiles` table) and
  change password (Supabase Auth `updateUser`).
- Middleware protects `/account/*` except the auth pages themselves — redirects
  to `/account/login` if there's no session.
- Header nav gets a "Sign in" / account menu link.
- The welcome popup and checkout flow are untouched — no password field added to
  either.

## Checkout → orders, and guest ↔ account linking

- `Cart.tsx` → `/api/checkout` → Stripe is unchanged. No auth plumbing added to
  this path.
- `/api/stripe/webhook`, on `checkout.session.completed` (where it already sends
  the confirmation email), additionally upserts a row into `orders`:
  - `guest_email` = Stripe's `customer_details.email`.
  - `customer_id`: look up `auth.users` by that email via Supabase's admin REST
    endpoint (`/auth/v1/admin/users?email=...`, service-role key) — link
    immediately if an account already exists, else `null`.
- **Guest → account linking (the other direction)**: on signup, run
  `UPDATE orders SET customer_id = :new_user_id WHERE customer_id IS NULL AND guest_email = :email`
  so any past guest order with a matching email attaches to the new account.
- Net effect: buying while logged in, or signing up later with the same email,
  both end with the order visible in "my orders" — zero changes to the hardened
  Stripe checkout code path itself.

## Admin migration

- `/admin`, `/api/admin/ship`, `/api/admin/resend-confirmation` switch from
  reading Stripe live (`listCompletedSessions`, `setPaymentIntentMeta`) to
  reading/writing the new `orders` table — one source of truth shared with the
  customer-facing page. Mark-shipped updates `orders.status` / `shipped_at` /
  `ship_tracking` directly; the shipping-notification email logic is unchanged,
  just fed from the new table instead of Stripe metadata.
- `src/lib/stripe.ts`'s session/PI helpers stay (still used by the webhook and
  `/thank-you`'s payment verification), but `/admin` no longer calls Stripe
  directly for listing/updating orders.
- Historical orders placed before this ships are **not** backfilled into the new
  table (see Out of scope) — `/admin` for those stays a Stripe-dashboard lookup.

## Customer-facing order pages

- `/account/orders` — list of the logged-in user's orders (via `customer_id`),
  status + item summary + tracking link when shipped.
- `/account/orders/[id]` — receipt/detail view, reusing the existing
  `/thank-you` receipt-rendering logic (factored into a shared component)
  instead of duplicating it.
- "Reorder" — re-adds that order's `items` snapshot to the current cart
  (localStorage), landing back at the existing cart/checkout flow.

## Security

- Service-role Supabase key is server-only (webhook, `/api/admin/*`,
  `/account/*` route handlers) — never shipped to the client.
- RLS default-deny + all reads mediated by our own API routes means even a
  leaked anon key exposes nothing.
- `/account/orders` route handlers always scope queries to the authenticated
  session's `user_id` from the verified session — never trust a client-supplied
  id.

## Out of scope (YAGNI)

- Social login / magic link (password-only, per scope decision above).
- Order cancellation/editing by the customer (view + reorder only, no mutation
  of an existing order).
- Migrating historical Stripe-only orders (placed before this ships) into the
  new `orders` table — starts fresh from ship date.
- Email/marketing preference center beyond what Resend Audience already
  provides via the popup plan.
- Account creation inside the welcome popup or the pre-Stripe cart step (popup
  stays email-only; account creation happens via `/account/signup` or the
  guest→account auto-link on a later signup).

## Testing

- **Signup/login/reset**: valid/invalid credentials, session persists across
  reload, `/account/*` redirects to login when signed out.
- **Guest checkout unaffected**: full purchase flow with no account produces
  identical Stripe/email behavior to today.
- **Webhook order write**: `checkout.session.completed` upserts exactly one
  `orders` row (idempotent on retry/replay), `customer_id` set when the buyer's
  email matches an existing account, `null` otherwise.
- **Guest → account linking**: sign up with an email matching a prior guest
  order; that order appears in `/account/orders` immediately after signup.
- **Admin migration**: mark-shipped in `/admin` updates the same row
  `/account/orders/[id]` reads — no drift between the two views.
- **RLS**: a user cannot read another user's orders (verified server-side scoping
  in route handlers; RLS itself default-denies anon/client access as a backstop).
- **Regression**: `/thank-you` payment verification and existing admin login
  continue to work unchanged.
