# Customer Accounts + Order Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the welcome-gift popup + promo code (already-approved, unbuilt), then customer accounts (email/password via Supabase Auth), an `orders` table fed by the Stripe webhook, and customer-facing order management (`/account/orders`), while migrating Jessie's `/admin` to the same `orders` table so both views share one source of truth.

**Architecture:** Phase 1 builds the welcome-gift popup exactly as speced in `2026-07-17-welcome-gift-popup-design.md` (this plan supersedes and subsumes `docs/superpowers/plans/2026-07-17-welcome-gift-popup.md` — do not run that file separately). Phase 2+ adds a **new, separate Supabase project** (never the legacy `matness.co` pricing project) for Auth + a Postgres `orders`/`profiles` schema. Auth uses the official `@supabase/supabase-js` + `@supabase/ssr` (the one new dependency in this codebase); everything else (Stripe, Resend, and the new `orders` table itself) stays on the existing zero-SDK REST-over-`fetch` pattern via a new `src/lib/orders.ts`. The Stripe webhook upserts an `orders` row on payment and looks up a matching account by email (guest→account auto-link, both directions). `/admin` switches from reading Stripe live to reading/writing `orders`.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Tailwind v3, Bun. Stripe + Resend via REST (no SDK, unchanged). New: `@supabase/supabase-js` + `@supabase/ssr` for Auth only. New Supabase Postgres project (schema in `supabase/schema.sql`, applied manually via the SQL editor — no migration tooling in this repo).

## Global Constraints

- **No test framework exists in this repo** (scripts are only `dev`/`build`/`start`/`lint`). Verification per task = `bunx tsc --noEmit` (typecheck), `bun run lint`, and — for UI/route tasks — a manual browser/curl check. Do NOT invent `vitest`/`jest` steps.
- **Package manager is Bun** (`bun.lock`). Use `bun add`, `bun run <script>`, `bunx <bin>`.
- **Only ONE new dependency pair is allowed**: `@supabase/supabase-js` + `@supabase/ssr`, isolated to `src/lib/supabase/*` and the account auth pages. Everything else (orders table reads/writes, Stripe, Resend) stays zero-SDK REST, matching `src/lib/stripe.ts`'s style.
- **Two separate Supabase projects exist. Never confuse them:**
  - Legacy/pricing project (`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`, already in `.env.example`) — read-only, `pricing_tiers` only. NEVER write to it; it also holds the CEO's real `dealers`/`wallet_transactions` data we don't own.
  - New accounts/orders project (`NEXT_PUBLIC_ACCOUNTS_SUPABASE_URL` / `NEXT_PUBLIC_ACCOUNTS_SUPABASE_ANON_KEY` / `ACCOUNTS_SUPABASE_SERVICE_ROLE_KEY`) — created in this plan. Auth + `profiles` + `orders`.
- **RLS default-deny on the new project.** No PostgREST policies are created — only the service-role key (server-only, via `src/lib/orders.ts` / `src/lib/profiles.ts`) reads or writes `orders`/`profiles`. The anon key is used ONLY for Supabase Auth (signup/login/session), never for direct table access.
- **Promo code is exactly `MATNESS100`**; discount label is exactly `RM100 off your first order` (Phase 1, unchanged from the approved popup spec).
- **Server never trusts a client-supplied discount, user id, or order id.** Checkout maps the promo code name → server-held Stripe id (Phase 1). Account/order routes always resolve the customer id from the verified Supabase session — never from a request body/query param.
- **Hydration safety:** never read `localStorage` during render — gate on a `mounted` state set in `useEffect` (see `src/components/Cart.tsx:35-37`).
- **API routes that touch env-guarded services must be safe no-ops when unconfigured** (mirror `sendEmail()` in `src/lib/email.ts:27-32` and `configured()` guards introduced in `src/lib/orders.ts` below).
- **Portal CSS-var scoping:** the popup renders via `createPortal(..., document.body)`, OUTSIDE `page.tsx`'s wrapper `div` — the scoped `--v2-mono`/`--v2-body`/`--v2-display` vars do NOT resolve there. Use only vars defined on `<html>`: `--font-inter` (sans) and `--font-fraunces` (serif). New `/account/*` pages are their own route (not portalled) so they CAN define their own local `--v2-*` vars the way `/admin/page.tsx` and `/thank-you/page.tsx` already do (`Instrument_Serif` + `Hanken_Grotesk`, see `src/app/admin/page.tsx:16-17,116-121`) — follow that exact pattern for visual consistency with `/admin` and `/thank-you`.
- **Theme tokens**: reuse `src/components/v2/theme.ts` exports (`BG, SURFACE, SURFACE2, TEXT, SUB, BRASS, DATUM, LINE, accentOnDark, ONDARK`) everywhere — no new color constants.
- **`orders.id` is always the Stripe Checkout Session id** (text primary key) — never generate a separate order id.
- **Order upsert is insert-only, never blind-upsert.** The webhook checks whether an `orders` row already exists before inserting, so a webhook retry never clobbers fulfilment fields (`status`, `shipped_at`, etc.) that `/admin` may have since written. See Task 17.

---

## Phase 1 — Welcome-gift popup + promo (already-approved design, unbuilt)

This phase is copied verbatim from the approved, standalone `docs/superpowers/plans/2026-07-17-welcome-gift-popup.md` — implement Tasks 1–5 exactly as written there. Do not re-derive; open that file and execute it task-by-task using the same sub-skill this plan uses. Once done, treat `docs/superpowers/plans/2026-07-17-welcome-gift-popup.md` as historical/superseded (do not delete it — it's the record of the original design) and continue with Phase 2 below.

**Checklist (for tracking only — full steps live in the referenced file):**
- [ ] Task 1: Shared promo constants (`src/lib/promo.ts`)
- [ ] Task 2: `trackLead` analytics helper (`src/lib/analytics.ts`)
- [ ] Task 3: Email-capture API route (`src/app/api/subscribe/route.ts`) + env doc
- [ ] Task 4: The popup component + mount (`src/components/v2/PromoPopup.tsx`, `src/app/layout.tsx`)
- [ ] Task 5: Arm the promo through checkout (`src/components/Cart.tsx`, `src/app/api/checkout/route.ts`) + env doc

---

## Phase 2 — New Supabase project, dependency, schema

### Task 6: Add the Supabase auth dependency, new env vars, and the schema SQL

**Files:**
- Modify: `package.json` (add `@supabase/supabase-js`, `@supabase/ssr`)
- Modify: `.env.example` (document the 3 new accounts-project env vars)
- Create: `supabase/schema.sql` (manual SQL-editor migration, plus setup instructions)

**Interfaces:**
- Produces: `profiles` and `orders` tables in the new Supabase project, RLS enabled with zero policies (default-deny).

- [ ] **Step 1: Install the dependencies**

Run:
```bash
bun add @supabase/supabase-js @supabase/ssr
```
Expected: `package.json` gains both packages under `dependencies`; `bun.lock` updates.

- [ ] **Step 2: Document the new env vars — append to `.env.example`**

```
# --- Customer accounts + orders (NEW, SEPARATE Supabase project) -----------
# This is a DIFFERENT project from NEXT_PUBLIC_SUPABASE_URL above (that one is
# the legacy matness.co pricing-only project — never write to it). Create a
# fresh project at https://supabase.com/dashboard, then:
#   1. Run supabase/schema.sql in the SQL editor (creates `profiles` + `orders`,
#      RLS enabled with NO policies — only the service-role key can read/write).
#   2. Project Settings -> API -> copy the Project URL and the two keys below.
#
#   NEXT_PUBLIC_ACCOUNTS_SUPABASE_URL        Project URL (safe to expose)
#   NEXT_PUBLIC_ACCOUNTS_SUPABASE_ANON_KEY   anon/public key (safe to expose;
#                                             used ONLY for Supabase Auth)
#   ACCOUNTS_SUPABASE_SERVICE_ROLE_KEY       service_role key — SECRET. Server
#                                             only. Never send to the client.
#                                             Bypasses RLS; every order/profile
#                                             read or write goes through it.
NEXT_PUBLIC_ACCOUNTS_SUPABASE_URL=
NEXT_PUBLIC_ACCOUNTS_SUPABASE_ANON_KEY=
ACCOUNTS_SUPABASE_SERVICE_ROLE_KEY=
```

- [ ] **Step 3: Create `supabase/schema.sql`**

```sql
-- MATNESS accounts + orders schema.
-- Run once in the NEW Supabase project's SQL editor (Dashboard -> SQL Editor).
-- This is a different project from the legacy matness.co pricing project —
-- do not run this against that one.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  phone text,
  shipping_address jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
-- No policies defined on purpose: RLS default-denies anon/authenticated
-- access via PostgREST. Only the service-role key (used server-side in
-- src/lib/profiles.ts) can read or write, which bypasses RLS entirely.

create table public.orders (
  id text primary key, -- Stripe checkout session id (cs_...)
  customer_id uuid references auth.users(id) on delete set null,
  guest_email text not null,
  status text not null default 'processing'
    check (status in ('processing', 'shipped', 'delivered', 'cancelled')),
  amount_total_cents integer not null default 0,
  currency text not null default 'myr',
  items jsonb not null default '[]'::jsonb,
  shipping jsonb,
  promo_code text,
  stripe_payment_intent_id text,
  ship_carrier text,
  ship_tracking text,
  ship_tracking_url text,
  created_at timestamptz not null default now(),
  shipped_at timestamptz,
  confirmation_email_at timestamptz
);
alter table public.orders enable row level security;
-- Same as above: no policies, service-role-only access via src/lib/orders.ts.

create index orders_customer_id_idx on public.orders (customer_id);
create index orders_guest_email_idx on public.orders (lower(guest_email));
```

- [ ] **Step 4: Manual setup (document, don't automate — no Supabase CLI in this repo)**

In the Supabase Dashboard for the NEW project:
1. SQL Editor → paste and run `supabase/schema.sql`.
2. Authentication → Providers → confirm "Email" is enabled (default) and disable any provider you don't want (e.g. leave phone/OAuth off — this plan is email+password only).
3. Authentication → Email Templates → optionally customize the "Reset password" template (default works for Task 12).
4. Project Settings → API → copy `Project URL`, `anon public` key, and `service_role` key into `.env.local` under the 3 new vars from Step 2.

- [ ] **Step 5: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors (new deps installed but not yet imported anywhere).

- [ ] **Step 6: Commit**

```bash
git add package.json bun.lock .env.example supabase/schema.sql
git commit -m "feat: add Supabase Auth deps + new accounts/orders project schema"
```

---

### Task 7: Supabase client helpers (`src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`)

Isolate all `@supabase/ssr` usage to this one directory, per Global Constraints.

**Files:**
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/server.ts`

**Interfaces:**
- Produces:
  - `export function createBrowserSupabase(): SupabaseClient` (client component use)
  - `export async function createServerSupabase(): Promise<SupabaseClient>` (server component / route handler use, reads/writes cookies via `next/headers`)

- [ ] **Step 1: Create the browser client**

```ts
// src/lib/supabase/client.ts
"use client";

import { createBrowserClient } from "@supabase/ssr";

/** One Supabase Auth client per browser tab. Anon key only — never the
 * service-role key, which must never reach client code. */
export function createBrowserSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_ACCOUNTS_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_ACCOUNTS_SUPABASE_ANON_KEY!
  );
}
```

- [ ] **Step 2: Create the server client**

```ts
// src/lib/supabase/server.ts
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

/** Server component / route handler Supabase client — reads the session from
 * cookies. Anon key only (RLS-scoped to the signed-in user for Auth calls;
 * table access for orders/profiles never goes through this client — that's
 * src/lib/orders.ts and src/lib/profiles.ts with the service-role key). */
export async function createServerSupabase() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_ACCOUNTS_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_ACCOUNTS_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component render — middleware (Task 8)
            // already refreshes the session, so this is safe to ignore.
          }
        },
      },
    }
  );
}
```

- [ ] **Step 3: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/lib/supabase/client.ts src/lib/supabase/server.ts
git commit -m "feat: Supabase Auth client/server helpers"
```

---

### Task 8: Session-refresh middleware + `/account/*` route protection

**Files:**
- Create: `src/middleware.ts`

**Interfaces:**
- Consumes: `@supabase/ssr`'s `createServerClient`.
- Produces: middleware that refreshes the Supabase session cookie on every request and redirects unauthenticated visitors away from protected `/account/*` pages.

- [ ] **Step 1: Create the middleware**

```ts
// src/middleware.ts
import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Auth pages under /account/* that must stay reachable while signed out.
const PUBLIC_ACCOUNT_PATHS = new Set([
  "/account/login",
  "/account/signup",
  "/account/forgot-password",
  "/account/reset-password",
]);

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_ACCOUNTS_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_ACCOUNTS_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value));
          res = NextResponse.next({ request: req });
          cookiesToSet.forEach(({ name, value, options }) =>
            res.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Touching getUser() is what actually refreshes an expiring session cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = req.nextUrl.pathname;
  const isAccountPath = path.startsWith("/account");
  const isPublicAccountPath = PUBLIC_ACCOUNT_PATHS.has(path);

  if (isAccountPath && !isPublicAccountPath && !user) {
    const redirectUrl = new URL("/account/login", req.url);
    redirectUrl.searchParams.set("next", path);
    return NextResponse.redirect(redirectUrl);
  }

  return res;
}

export const config = {
  matcher: ["/account/:path*"],
};
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manual check**

Run `bun run dev`, then:
```bash
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' http://localhost:3000/account/orders
```
Expected: `307` (or `308`) redirecting to `/account/login?next=%2Faccount%2Forders` — the page doesn't exist yet (Task 21), but the middleware redirect must fire before a 404.

- [ ] **Step 4: Commit**

```bash
git add src/middleware.ts
git commit -m "feat: middleware protects /account/* and refreshes Supabase sessions"
```

---

## Phase 3 — Orders REST library (zero-SDK, mirrors `src/lib/stripe.ts`)

### Task 9: `src/lib/orders.ts`

The single place that talks to the new project's Postgres REST endpoint (PostgREST) with the service-role key. No `@supabase/supabase-js` here — plain `fetch`, same style as `stripe.ts`.

**Files:**
- Create: `src/lib/orders.ts`

**Interfaces:**
- Consumes: `StripeSession`, `StripeLineItem`, `shippingDetails`, `paymentIntentId` from `@/lib/stripe`.
- Produces:
  - `export type OrderStatus = "processing" | "shipped" | "delivered" | "cancelled"`
  - `export type OrderItemSnapshot = { description: string; quantity: number; amount_total: number; currency: string }`
  - `export type OrderRow = { id: string; customer_id: string | null; guest_email: string; status: OrderStatus; amount_total_cents: number; currency: string; items: OrderItemSnapshot[]; shipping: unknown; promo_code: string | null; stripe_payment_intent_id: string | null; ship_carrier: string | null; ship_tracking: string | null; ship_tracking_url: string | null; created_at: string; shipped_at: string | null; confirmation_email_at: string | null }`
  - `export function ordersConfigured(): boolean`
  - `export async function findAuthUserIdByEmail(email: string): Promise<string | null>`
  - `export async function upsertOrderFromSession(session: StripeSession, promoCode: string | null): Promise<boolean>`
  - `export async function listOrdersForAdmin(limit?: number): Promise<OrderRow[]>`
  - `export async function getOrderById(id: string): Promise<OrderRow | null>`
  - `export async function listOrdersForCustomer(customerId: string): Promise<OrderRow[]>`
  - `export async function markShipped(id: string, ship: { carrier: string; tracking: string; trackingUrl: string }): Promise<boolean>`
  - `export async function markConfirmationEmailSent(id: string): Promise<void>`
  - `export async function linkGuestOrdersToCustomer(email: string, customerId: string): Promise<void>`

- [ ] **Step 1: Create the file**

```ts
// src/lib/orders.ts
/* Orders table — plain REST against the NEW accounts/orders Supabase project's
 * PostgREST endpoint, using the service-role key (bypasses RLS by design — see
 * supabase/schema.sql, which defines no policies). Same zero-SDK approach as
 * src/lib/stripe.ts. NEVER import this with the anon key or from client code. */

import type { StripeSession } from "@/lib/stripe";
import { shippingDetails, paymentIntentId } from "@/lib/stripe";

export type OrderStatus = "processing" | "shipped" | "delivered" | "cancelled";

export type OrderItemSnapshot = {
  description: string;
  quantity: number;
  amount_total: number;
  currency: string;
};

export type OrderRow = {
  id: string;
  customer_id: string | null;
  guest_email: string;
  status: OrderStatus;
  amount_total_cents: number;
  currency: string;
  items: OrderItemSnapshot[];
  shipping: unknown;
  promo_code: string | null;
  stripe_payment_intent_id: string | null;
  ship_carrier: string | null;
  ship_tracking: string | null;
  ship_tracking_url: string | null;
  created_at: string;
  shipped_at: string | null;
  confirmation_email_at: string | null;
};

function baseUrl(): string | null {
  return process.env.NEXT_PUBLIC_ACCOUNTS_SUPABASE_URL || null;
}

function serviceKey(): string | null {
  return process.env.ACCOUNTS_SUPABASE_SERVICE_ROLE_KEY || null;
}

export function ordersConfigured(): boolean {
  return !!(baseUrl() && serviceKey());
}

function restHeaders(extra?: Record<string, string>): Record<string, string> {
  const key = serviceKey()!;
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

/** Look up an existing account by email via the GoTrue admin API. Used to
 * auto-link a paid order to an account that already exists at checkout time. */
export async function findAuthUserIdByEmail(email: string): Promise<string | null> {
  if (!ordersConfigured()) return null;
  try {
    const res = await fetch(
      `${baseUrl()}/auth/v1/admin/users?email=${encodeURIComponent(email)}`,
      { headers: restHeaders(), cache: "no-store" }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { users?: { id: string; email?: string }[] };
    const match = (data.users ?? []).find(
      (u) => (u.email || "").toLowerCase() === email.toLowerCase()
    );
    return match?.id ?? null;
  } catch {
    return null;
  }
}

/** Insert-only, idempotent: if the order already exists (webhook retry), this
 * is a no-op and returns true WITHOUT touching the row — so a retry can never
 * clobber fulfilment fields (status/shipped_at/...) /admin may have written. */
export async function upsertOrderFromSession(
  session: StripeSession,
  promoCode: string | null
): Promise<boolean> {
  if (!ordersConfigured()) return false;
  const email = session.customer_details?.email;
  if (!email || !session.id) return false;

  try {
    const existing = await fetch(
      `${baseUrl()}/rest/v1/orders?id=eq.${encodeURIComponent(session.id)}&select=id`,
      { headers: restHeaders(), cache: "no-store" }
    );
    if (existing.ok) {
      const rows = (await existing.json()) as { id: string }[];
      if (rows.length > 0) return true; // already recorded — idempotent no-op
    }

    const customerId = await findAuthUserIdByEmail(email);
    const items: OrderItemSnapshot[] = (session.line_items?.data ?? []).map((li) => ({
      description: li.description || "Bespoke leather mats",
      quantity: li.quantity ?? 1,
      amount_total: li.amount_total ?? 0,
      currency: (li.currency || session.currency || "myr").toLowerCase(),
    }));

    const row = {
      id: session.id,
      customer_id: customerId,
      guest_email: email,
      status: "processing" as const,
      amount_total_cents: session.amount_total ?? 0,
      currency: (session.currency || "myr").toLowerCase(),
      items,
      shipping: shippingDetails(session),
      promo_code: promoCode,
      stripe_payment_intent_id: paymentIntentId(session),
    };

    const res = await fetch(`${baseUrl()}/rest/v1/orders`, {
      method: "POST",
      headers: restHeaders(),
      body: JSON.stringify([row]),
    });
    return res.ok;
  } catch (e) {
    console.error("[orders] upsertOrderFromSession failed", e);
    return false;
  }
}

/** Newest-first, for /admin. */
export async function listOrdersForAdmin(limit = 100): Promise<OrderRow[]> {
  if (!ordersConfigured()) return [];
  try {
    const res = await fetch(
      `${baseUrl()}/rest/v1/orders?select=*&order=created_at.desc&limit=${limit}`,
      { headers: restHeaders(), cache: "no-store" }
    );
    if (!res.ok) return [];
    return (await res.json()) as OrderRow[];
  } catch {
    return [];
  }
}

export async function getOrderById(id: string): Promise<OrderRow | null> {
  if (!ordersConfigured()) return null;
  try {
    const res = await fetch(
      `${baseUrl()}/rest/v1/orders?id=eq.${encodeURIComponent(id)}&select=*`,
      { headers: restHeaders(), cache: "no-store" }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as OrderRow[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

/** Scoped to one customer — the caller MUST have resolved customerId from a
 * verified session, never from client input. */
export async function listOrdersForCustomer(customerId: string): Promise<OrderRow[]> {
  if (!ordersConfigured()) return [];
  try {
    const res = await fetch(
      `${baseUrl()}/rest/v1/orders?customer_id=eq.${encodeURIComponent(customerId)}&select=*&order=created_at.desc`,
      { headers: restHeaders(), cache: "no-store" }
    );
    if (!res.ok) return [];
    return (await res.json()) as OrderRow[];
  } catch {
    return [];
  }
}

export async function markShipped(
  id: string,
  ship: { carrier: string; tracking: string; trackingUrl: string }
): Promise<boolean> {
  if (!ordersConfigured()) return false;
  try {
    const res = await fetch(`${baseUrl()}/rest/v1/orders?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: restHeaders(),
      body: JSON.stringify({
        status: "shipped",
        shipped_at: new Date().toISOString(),
        ship_carrier: ship.carrier,
        ship_tracking: ship.tracking,
        ship_tracking_url: ship.trackingUrl,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function markConfirmationEmailSent(id: string): Promise<void> {
  if (!ordersConfigured()) return;
  try {
    await fetch(`${baseUrl()}/rest/v1/orders?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: restHeaders(),
      body: JSON.stringify({ confirmation_email_at: new Date().toISOString() }),
    });
  } catch {
    /* best-effort marker only — never block the email send over this */
  }
}

/** Guest -> account linking, the signup-time direction. Case-insensitive
 * exact match (PostgREST `ilike` with no wildcards = case-insensitive `=`). */
export async function linkGuestOrdersToCustomer(email: string, customerId: string): Promise<void> {
  if (!ordersConfigured()) return;
  try {
    await fetch(
      `${baseUrl()}/rest/v1/orders?customer_id=is.null&guest_email=ilike.${encodeURIComponent(email)}`,
      {
        method: "PATCH",
        headers: restHeaders(),
        body: JSON.stringify({ customer_id: customerId }),
      }
    );
  } catch {
    /* best-effort — worst case the buyer's older guest order stays unlinked */
  }
}
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/orders.ts
git commit -m "feat: orders.ts — zero-SDK REST helpers for the new orders table"
```

---

### Task 10: `src/lib/profiles.ts`

Same REST pattern as Task 9, for the `profiles` table (name/phone/shipping address).

**Files:**
- Create: `src/lib/profiles.ts`

**Interfaces:**
- Produces:
  - `export type ShippingAddress = { line1?: string; line2?: string; city?: string; state?: string; postalCode?: string; country?: string }`
  - `export type ProfileRow = { id: string; name: string | null; phone: string | null; shipping_address: ShippingAddress | null }`
  - `export async function getProfile(userId: string): Promise<ProfileRow | null>`
  - `export async function upsertProfile(userId: string, patch: { name?: string; phone?: string; shipping_address?: ShippingAddress }): Promise<boolean>`

- [ ] **Step 1: Create the file**

```ts
// src/lib/profiles.ts
/* Profiles table — same zero-SDK REST pattern as src/lib/orders.ts. */

export type ShippingAddress = {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
};

export type ProfileRow = {
  id: string;
  name: string | null;
  phone: string | null;
  shipping_address: ShippingAddress | null;
};

function baseUrl(): string | null {
  return process.env.NEXT_PUBLIC_ACCOUNTS_SUPABASE_URL || null;
}

function serviceKey(): string | null {
  return process.env.ACCOUNTS_SUPABASE_SERVICE_ROLE_KEY || null;
}

function restHeaders(extra?: Record<string, string>): Record<string, string> {
  const key = serviceKey()!;
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

export async function getProfile(userId: string): Promise<ProfileRow | null> {
  if (!baseUrl() || !serviceKey()) return null;
  try {
    const res = await fetch(
      `${baseUrl()}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=*`,
      { headers: restHeaders(), cache: "no-store" }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as ProfileRow[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

/** Upsert on the `id` primary key (one row per auth user). */
export async function upsertProfile(
  userId: string,
  patch: { name?: string; phone?: string; shipping_address?: ShippingAddress }
): Promise<boolean> {
  if (!baseUrl() || !serviceKey()) return false;
  try {
    const res = await fetch(`${baseUrl()}/rest/v1/profiles`, {
      method: "POST",
      headers: restHeaders({ Prefer: "resolution=merge-duplicates" }),
      body: JSON.stringify([{ id: userId, ...patch, updated_at: new Date().toISOString() }]),
    });
    return res.ok;
  } catch {
    return false;
  }
}
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/profiles.ts
git commit -m "feat: profiles.ts — zero-SDK REST helpers for the profiles table"
```

---

## Phase 4 — Auth pages

### Task 11: `/account/signup` page

**Files:**
- Create: `src/app/account/signup/page.tsx` (server component shell + metadata)
- Create: `src/app/account/signup/SignupForm.tsx` (client component)
- Create: `src/app/api/account/link-guest-orders/route.ts` (server route, called after a successful signup)

**Interfaces:**
- Consumes: `createBrowserSupabase` from `@/lib/supabase/client`; theme tokens from `@/components/v2/theme`.
- Produces: `POST /api/account/link-guest-orders` — no body (reads the caller's session); `200 { ok: true }` always (best-effort).

- [ ] **Step 1: Create the link-guest-orders route**

```ts
// src/app/api/account/link-guest-orders/route.ts
import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { linkGuestOrdersToCustomer } from "@/lib/orders";

export const runtime = "nodejs";

/** Called right after signup: attach any past guest order matching this
 * account's email. Requires a verified session — never trusts a client id. */
export async function POST() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return NextResponse.json({ ok: true });

  await linkGuestOrdersToCustomer(user.email, user.id);
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 2: Create the signup page shell**

```tsx
// src/app/account/signup/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { BG, TEXT, SUB, accentOnDark } from "@/components/v2/theme";
import SignupForm from "./SignupForm";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Create Account — MATNESS",
  robots: { index: false, follow: false },
};

export default function SignupPage() {
  return (
    <main
      className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-16"
      style={{ background: BG, color: TEXT, fontFamily: body.style.fontFamily }}
    >
      <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-8 w-auto" priority />
      <h1 className="mt-8" style={{ fontFamily: display.style.fontFamily, fontSize: "1.8rem" }}>
        Create your account
      </h1>
      <p className="mt-2 text-sm" style={{ color: SUB }}>
        Track orders, reorder in one click, save your details.
      </p>

      <SignupForm />

      <p className="mt-6 text-xs" style={{ color: SUB }}>
        Already have an account?{" "}
        <Link href="/account/login" style={{ color: accentOnDark }}>Sign in</Link>
      </p>
      <p className="mt-10 text-xs" style={{ color: SUB }}>
        <Link href="/" style={{ color: accentOnDark }}>← matness.co</Link>
      </p>
    </main>
  );
}
```

- [ ] **Step 3: Create the client form**

```tsx
// src/app/account/signup/SignupForm.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { SURFACE, TEXT, SUB, DATUM, LINE, BG } from "@/components/v2/theme";

export default function SignupForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const { error: signUpError } = await supabase.auth.signUp({ email, password });
    if (signUpError) {
      setError(signUpError.message);
      setBusy(false);
      return;
    }
    // Best-effort: attach any past guest order placed with this email.
    fetch("/api/account/link-guest-orders", { method: "POST" }).catch(() => {});
    router.push("/account/orders");
    router.refresh();
  };

  const input = { background: BG, border: `1px solid ${LINE}`, color: TEXT } as React.CSSProperties;

  return (
    <form onSubmit={submit} className="mt-8 w-full max-w-xs" noValidate>
      <input
        type="email"
        required
        autoComplete="email"
        placeholder="Email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full rounded-xl px-4 py-3.5 text-sm outline-none"
        style={input}
      />
      <input
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        placeholder="Password (min. 8 characters)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="mt-3 w-full rounded-xl px-4 py-3.5 text-sm outline-none"
        style={input}
      />
      {error && (
        <p className="mt-2 text-xs" style={{ color: DATUM }}>{error}</p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="mt-4 w-full rounded-full py-3.5 text-[0.72rem] uppercase tracking-[0.2em] disabled:opacity-50"
        style={{ background: TEXT, color: BG }}
      >
        {busy ? "Creating account…" : "Create account"}
      </button>
      <p className="mt-3 text-center text-[0.66rem] leading-relaxed" style={{ color: SUB }}>
        By creating an account you agree to be contacted about your orders.
      </p>
    </form>
  );
}
```

- [ ] **Step 4: Typecheck + lint**

Run: `bunx tsc --noEmit && bun run lint`
Expected: no errors.

- [ ] **Step 5: Manual check**

With `.env.local` pointed at a real (test) Supabase project (Task 6), run `bun run dev`, visit `/account/signup`, submit a valid email + 8+ char password. Expected: redirected to `/account/orders` (will 307→login until Task 21 exists — fine for this task; verify no client-side error and that Supabase Dashboard → Authentication → Users shows the new user).

- [ ] **Step 6: Commit**

```bash
git add src/app/account/signup src/app/api/account/link-guest-orders
git commit -m "feat: /account/signup — email+password signup + guest-order linking"
```

---

### Task 12: `/account/login` page

**Files:**
- Create: `src/app/account/login/page.tsx`
- Create: `src/app/account/login/LoginForm.tsx`

**Interfaces:**
- Consumes: `createBrowserSupabase` from `@/lib/supabase/client`.

- [ ] **Step 1: Create the page shell**

```tsx
// src/app/account/login/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { BG, TEXT, SUB, accentOnDark } from "@/components/v2/theme";
import LoginForm from "./LoginForm";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Sign In — MATNESS",
  robots: { index: false, follow: false },
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <main
      className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-16"
      style={{ background: BG, color: TEXT, fontFamily: body.style.fontFamily }}
    >
      <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-8 w-auto" priority />
      <h1 className="mt-8" style={{ fontFamily: display.style.fontFamily, fontSize: "1.8rem" }}>
        Sign in
      </h1>
      <p className="mt-2 text-sm" style={{ color: SUB }}>Access your orders and account.</p>

      <LoginForm searchParamsPromise={searchParams} />

      <p className="mt-4 text-xs" style={{ color: SUB }}>
        <Link href="/account/forgot-password" style={{ color: accentOnDark }}>Forgot password?</Link>
      </p>
      <p className="mt-3 text-xs" style={{ color: SUB }}>
        New here? <Link href="/account/signup" style={{ color: accentOnDark }}>Create an account</Link>
      </p>
      <p className="mt-10 text-xs" style={{ color: SUB }}>
        <Link href="/" style={{ color: accentOnDark }}>← matness.co</Link>
      </p>
    </main>
  );
}
```

- [ ] **Step 2: Create the client form**

```tsx
// src/app/account/login/LoginForm.tsx
"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { TEXT, DATUM, LINE, BG } from "@/components/v2/theme";

export default function LoginForm({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ next?: string }>;
}) {
  const { next } = use(searchParamsPromise);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      setError("Incorrect email or password.");
      setBusy(false);
      return;
    }
    router.push(next && next.startsWith("/account") ? next : "/account/orders");
    router.refresh();
  };

  const input = { background: BG, border: `1px solid ${LINE}`, color: TEXT } as React.CSSProperties;

  return (
    <form onSubmit={submit} className="mt-8 w-full max-w-xs" noValidate>
      <input
        type="email"
        required
        autoComplete="email"
        placeholder="Email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full rounded-xl px-4 py-3.5 text-sm outline-none"
        style={input}
      />
      <input
        type="password"
        required
        autoComplete="current-password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="mt-3 w-full rounded-xl px-4 py-3.5 text-sm outline-none"
        style={input}
      />
      {error && <p className="mt-2 text-xs" style={{ color: DATUM }}>{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="mt-4 w-full rounded-full py-3.5 text-[0.72rem] uppercase tracking-[0.2em] disabled:opacity-50"
        style={{ background: TEXT, color: BG }}
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
```

- [ ] **Step 3: Typecheck + lint**

Run: `bunx tsc --noEmit && bun run lint`
Expected: no errors.

- [ ] **Step 4: Manual check**

Sign in with the account created in Task 11. Expected: redirected to `/account/orders` (still 307→login until Task 21 — verify the Supabase session cookie is set via DevTools → Application → Cookies, name starts with `sb-`).

- [ ] **Step 5: Commit**

```bash
git add src/app/account/login
git commit -m "feat: /account/login — email+password sign in"
```

---

### Task 13: `/account/forgot-password` + `/account/reset-password` pages

**Files:**
- Create: `src/app/account/forgot-password/page.tsx`
- Create: `src/app/account/reset-password/page.tsx`
- Create: `src/app/account/reset-password/ResetPasswordForm.tsx`

**Interfaces:**
- Consumes: `createBrowserSupabase`; `supabase.auth.resetPasswordForEmail`, `supabase.auth.updateUser`.

- [ ] **Step 1: Create the forgot-password page (self-contained client component, no separate form file needed — single input)**

```tsx
// src/app/account/forgot-password/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { BG, TEXT, SUB, LINE, accentOnDark } from "@/components/v2/theme";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const supabase = createBrowserSupabase();
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/account/reset-password`,
    });
    // Always show the same success state, whether or not the email exists —
    // never reveal account existence via this form.
    setSent(true);
    setBusy(false);
  };

  return (
    <main
      className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-16 text-center"
      style={{ background: BG, color: TEXT }}
    >
      <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-8 w-auto" priority />
      <h1 className="mt-8 text-2xl">Reset your password</h1>
      {sent ? (
        <p className="mt-4 max-w-xs text-sm" style={{ color: SUB }}>
          If an account exists for {email}, a reset link is on its way.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-8 w-full max-w-xs" noValidate>
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl px-4 py-3.5 text-sm outline-none"
            style={{ background: BG, border: `1px solid ${LINE}`, color: TEXT }}
          />
          <button
            type="submit"
            disabled={busy}
            className="mt-4 w-full rounded-full py-3.5 text-[0.72rem] uppercase tracking-[0.2em] disabled:opacity-50"
            style={{ background: TEXT, color: BG }}
          >
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
      <p className="mt-10 text-xs" style={{ color: SUB }}>
        <Link href="/account/login" style={{ color: accentOnDark }}>← Back to sign in</Link>
      </p>
    </main>
  );
}
```

- [ ] **Step 2: Create the reset-password page shell**

```tsx
// src/app/account/reset-password/page.tsx
import Image from "next/image";
import { BG, TEXT } from "@/components/v2/theme";
import ResetPasswordForm from "./ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <main
      className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-16"
      style={{ background: BG, color: TEXT }}
    >
      <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-8 w-auto" priority />
      <h1 className="mt-8 text-2xl">Choose a new password</h1>
      <ResetPasswordForm />
    </main>
  );
}
```

- [ ] **Step 3: Create the reset form**

Supabase's password-recovery link lands here already signed into a temporary recovery session (handled client-side by the SDK reading the URL hash) — `updateUser` then sets the new password on that session.

```tsx
// src/app/account/reset-password/ResetPasswordForm.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { TEXT, SUB, DATUM, LINE, BG } from "@/components/v2/theme";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError(updateError.message);
      setBusy(false);
      return;
    }
    router.push("/account/orders");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="mt-8 w-full max-w-xs" noValidate>
      <input
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        placeholder="New password (min. 8 characters)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="w-full rounded-xl px-4 py-3.5 text-sm outline-none"
        style={{ background: BG, border: `1px solid ${LINE}`, color: TEXT }}
      />
      {error && <p className="mt-2 text-xs" style={{ color: DATUM }}>{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="mt-4 w-full rounded-full py-3.5 text-[0.72rem] uppercase tracking-[0.2em] disabled:opacity-50"
        style={{ background: TEXT, color: BG }}
      >
        {busy ? "Saving…" : "Save new password"}
      </button>
      <p className="mt-3 text-center text-[0.66rem]" style={{ color: SUB }}>
        This link works once — request a new one from the sign-in page if it's expired.
      </p>
    </form>
  );
}
```

- [ ] **Step 4: Typecheck + lint**

Run: `bunx tsc --noEmit && bun run lint`
Expected: no errors.

- [ ] **Step 5: Manual check**

Request a reset for the Task 11 test account, open the email (Resend/Supabase's own SMTP — check the Supabase Auth logs if no email provider is configured), click through, set a new password, confirm login works with the new password.

- [ ] **Step 6: Commit**

```bash
git add src/app/account/forgot-password src/app/account/reset-password
git commit -m "feat: /account/forgot-password + /account/reset-password"
```

---

### Task 14: `/account/profile` page + save API route

**Files:**
- Create: `src/app/account/profile/page.tsx` (server component — fetches the current profile)
- Create: `src/app/account/profile/ProfileForm.tsx` (client component)
- Create: `src/app/api/account/profile/route.ts` (PATCH — save profile fields; POST-style password change goes straight through the browser Supabase client, not this route)

**Interfaces:**
- Consumes: `createServerSupabase`, `getProfile`/`upsertProfile` from `@/lib/profiles`.
- Produces: `PATCH /api/account/profile` — body `{ name?: string; phone?: string; shipping_address?: ShippingAddress }` → `200 { ok: true }` / `401` if unauthenticated.

- [ ] **Step 1: Create the save route**

```ts
// src/app/api/account/profile/route.ts
import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { upsertProfile, type ShippingAddress } from "@/lib/profiles";

export const runtime = "nodejs";

export async function PATCH(req: Request) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  let body: { name?: string; phone?: string; shipping_address?: ShippingAddress };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const ok = await upsertProfile(user.id, {
    name: body.name?.trim().slice(0, 120),
    phone: body.phone?.trim().slice(0, 40),
    shipping_address: body.shipping_address,
  });
  if (!ok) return NextResponse.json({ error: "Save failed" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 2: Create the page (fetches current values server-side)**

```tsx
// src/app/account/profile/page.tsx
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { getProfile } from "@/lib/profiles";
import { BG, TEXT, SUB } from "@/components/v2/theme";
import AccountNav from "../AccountNav";
import ProfileForm from "./ProfileForm";

export const metadata: Metadata = {
  title: "My Account — MATNESS",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/account/login");

  const profile = await getProfile(user.id);

  return (
    <main className="min-h-[100svh] px-4 pb-24 pt-8 sm:px-8" style={{ background: BG, color: TEXT }}>
      <div className="mx-auto w-full max-w-lg">
        <AccountNav active="profile" />
        <h1 className="mt-6 text-2xl">Account details</h1>
        <p className="mt-1 text-sm" style={{ color: SUB }}>{user.email}</p>
        <ProfileForm
          initial={{
            name: profile?.name ?? "",
            phone: profile?.phone ?? "",
            shipping_address: profile?.shipping_address ?? {},
          }}
        />
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Create the shared account nav (used by both `/account/profile` and `/account/orders`, Task 21)**

```tsx
// src/app/account/AccountNav.tsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { LINE, SUB, TEXT, accentOnDark } from "@/components/v2/theme";

export default function AccountNav({ active }: { active: "orders" | "profile" }) {
  const router = useRouter();

  const signOut = async () => {
    const supabase = createBrowserSupabase();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const tab = (key: "orders" | "profile", href: string, label: string) => (
    <Link
      href={href}
      className="rounded-full px-3.5 py-1.5 text-[0.62rem] uppercase tracking-[0.16em]"
      style={{
        border: `1px solid ${active === key ? accentOnDark : LINE}`,
        color: active === key ? accentOnDark : SUB,
      }}
    >
      {label}
    </Link>
  );

  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-4">
        <Link href="/"><Image src="/logo.png" alt="MATNESS" width={140} height={50} className="h-6 w-auto" /></Link>
        <div className="flex gap-2">
          {tab("orders", "/account/orders", "My orders")}
          {tab("profile", "/account/profile", "Account")}
        </div>
      </div>
      <button
        type="button"
        onClick={signOut}
        className="rounded-full px-4 py-2 text-[0.62rem] uppercase tracking-[0.2em]"
        style={{ border: `1px solid ${LINE}`, color: SUB }}
      >
        Sign out
      </button>
    </header>
  );
}
```

- [ ] **Step 4: Create the profile form**

```tsx
// src/app/account/profile/ProfileForm.tsx
"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import type { ShippingAddress } from "@/lib/profiles";
import { BG, TEXT, SUB, DATUM, LINE, BRASS } from "@/components/v2/theme";

type Props = {
  initial: { name: string; phone: string; shipping_address: ShippingAddress };
};

export default function ProfileForm({ initial }: Props) {
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone);
  const [addr, setAddr] = useState<ShippingAddress>(initial.shipping_address);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  const input = { background: BG, border: `1px solid ${LINE}`, color: TEXT } as React.CSSProperties;
  const label = { fontSize: "0.62rem", letterSpacing: "0.2em", textTransform: "uppercase" as const, color: SUB };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, shipping_address: addr }),
    });
    setBusy(false);
    setSaved(res.ok);
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    setPwMsg(null);
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPwBusy(false);
    setPwMsg(error ? error.message : "Password updated.");
    if (!error) setNewPassword("");
  };

  return (
    <div className="mt-8 flex flex-col gap-8">
      <form onSubmit={save} className="rounded-2xl p-5" style={{ background: "transparent", border: `1px solid ${LINE}` }}>
        <p style={label}>Details</p>
        <div className="mt-3 grid gap-3">
          <input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
          <input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
          <input placeholder="Address line 1" value={addr.line1 ?? ""} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
          <input placeholder="Address line 2 (optional)" value={addr.line2 ?? ""} onChange={(e) => setAddr({ ...addr, line2: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="City" value={addr.city ?? ""} onChange={(e) => setAddr({ ...addr, city: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
            <input placeholder="Postal code" value={addr.postalCode ?? ""} onChange={(e) => setAddr({ ...addr, postalCode: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="State" value={addr.state ?? ""} onChange={(e) => setAddr({ ...addr, state: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
            <input placeholder="Country" value={addr.country ?? ""} onChange={(e) => setAddr({ ...addr, country: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
          </div>
        </div>
        <button type="submit" disabled={busy} className="mt-4 rounded-full px-6 py-2.5 text-[0.68rem] uppercase tracking-[0.18em] disabled:opacity-50" style={{ background: TEXT, color: BG }}>
          {busy ? "Saving…" : "Save details"}
        </button>
        {saved && <span className="ml-3 text-xs" style={{ color: BRASS }}>Saved.</span>}
      </form>

      <form onSubmit={changePassword} className="rounded-2xl p-5" style={{ border: `1px solid ${LINE}` }}>
        <p style={label}>Change password</p>
        <input
          type="password"
          minLength={8}
          placeholder="New password (min. 8 characters)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="mt-3 w-full max-w-xs rounded-lg px-4 py-3 text-sm outline-none"
          style={input}
        />
        <div className="mt-3">
          <button type="submit" disabled={pwBusy || newPassword.length < 8} className="rounded-full px-6 py-2.5 text-[0.68rem] uppercase tracking-[0.18em] disabled:opacity-50" style={{ border: `1px solid ${LINE}`, color: TEXT }}>
            {pwBusy ? "Updating…" : "Update password"}
          </button>
          {pwMsg && (
            <span className="ml-3 text-xs" style={{ color: pwMsg === "Password updated." ? BRASS : DATUM }}>{pwMsg}</span>
          )}
        </div>
      </form>
    </div>
  );
}
```

- [ ] **Step 5: Typecheck + lint**

Run: `bunx tsc --noEmit && bun run lint`
Expected: no errors.

- [ ] **Step 6: Manual check**

Signed in as the Task 11 account, visit `/account/profile`, save name/phone/address, reload → values persist. Change password, sign out, sign back in with the new password.

- [ ] **Step 7: Commit**

```bash
git add src/app/account/profile src/app/account/AccountNav.tsx src/app/api/account/profile
git commit -m "feat: /account/profile — edit details + change password"
```

---

## Phase 5 — Checkout metadata + webhook order write

### Task 15: Stamp the promo code into Stripe session metadata

Small addition to the Phase-1 checkout route so the webhook (Task 16) can read which promo (if any) was applied — Phase 1 applies the discount but never records the code name in metadata.

**Files:**
- Modify: `src/app/api/checkout/route.ts`

**Interfaces:**
- Produces: Stripe session `metadata.promo_code` set to `PROMO_CODE` when the discount was applied, absent otherwise.

- [ ] **Step 1: Add the metadata line**

In `src/app/api/checkout/route.ts`, immediately after the promo block added by Phase 1 Task 5 Step 5 (`params.set("discounts[0][promotion_code]", promoId); ... } else { params.set("allow_promotion_codes", "true"); }`), add:

```ts
    if (promoId && body.promo === PROMO_CODE) {
      params.set("metadata[promo_code]", PROMO_CODE);
    }
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/api/checkout/route.ts
git commit -m "feat: stamp promo code into Stripe session metadata for order records"
```

---

### Task 16: Webhook writes to the `orders` table

**Files:**
- Modify: `src/app/api/stripe/webhook/route.ts`

**Interfaces:**
- Consumes: `upsertOrderFromSession`, `markConfirmationEmailSent` from `@/lib/orders`.

- [ ] **Step 1: Import the new helpers**

At the top of `src/app/api/stripe/webhook/route.ts`, add:

```ts
import { upsertOrderFromSession, markConfirmationEmailSent } from "@/lib/orders";
```

- [ ] **Step 2: Call `upsertOrderFromSession` alongside the existing email logic**

Inside the `if (paid && session.id) { ... }` block (`src/app/api/stripe/webhook/route.ts:43-72`), right after `const full = await getCheckoutSession(String(session.id));` (line 48), add:

```ts
      if (full) {
        const promoCode = full.metadata?.promo_code ?? null;
        await upsertOrderFromSession(full, promoCode);
      }
```

- [ ] **Step 3: Also mark the confirmation email on the new table**

Right after the existing `if (pi) await setPaymentIntentMeta(pi, { confirmation_email_at: ... });` line (`src/app/api/stripe/webhook/route.ts:66`), add:

```ts
          await markConfirmationEmailSent(String(session.id));
```

- [ ] **Step 4: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors. `full.metadata` needs to exist on `StripeSession` — confirm `src/lib/stripe.ts`'s `StripeSession` type already includes `metadata?: Record<string, string>` (it does, `src/lib/stripe.ts:50`).

- [ ] **Step 5: Manual check (requires Stripe test keys + `stripe listen`)**

With `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and the accounts-project env vars all set locally, run `bun run dev` and `stripe listen --forward-to localhost:3000/api/stripe/webhook` in a second shell. Complete a real test-mode checkout. Expected: the existing confirmation email still sends, AND a new row appears in the `orders` table (verify via Supabase Dashboard → Table Editor → `orders`) with `guest_email` matching the buyer and `status = 'processing'`.

- [ ] **Step 6: Commit**

```bash
git add src/app/api/stripe/webhook/route.ts
git commit -m "feat: webhook upserts a row into the new orders table on payment"
```

---

## Phase 6 — Admin migration

### Task 17: `/admin` reads orders from the new table (pending-payment sessions still read from Stripe directly)

Orders only exist once paid — the `orders` table never contains unpaid/pending FPX sessions (the webhook only fires on `payment_status === 'paid'`). To avoid losing the "payment pending" visibility Jessie relies on, `/admin` keeps a small, unchanged Stripe read for that one bucket, and switches everything else (to-fulfil, shipped) to the new table.

**Files:**
- Modify: `src/app/admin/page.tsx`

**Interfaces:**
- Consumes: `listOrdersForAdmin` from `@/lib/orders`, plus the existing `listCompletedSessions` from `@/lib/stripe` (kept, scoped to `payment_status === 'unpaid'` only).
- Introduces a local normalized display type so the JSX handles one shape regardless of source.

- [ ] **Step 1: Add the normalized display type + mappers**

In `src/app/admin/page.tsx`, replace the imports (lines 1–14) with:

```tsx
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Image from "next/image";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { ADMIN_COOKIE, verifySessionValue } from "@/lib/adminAuth";
import { listCompletedSessions, shippingDetails, type StripeSession } from "@/lib/stripe";
import { listOrdersForAdmin, type OrderRow } from "@/lib/orders";
import { BG, SURFACE, SURFACE2, TEXT, SUB, BRASS, DATUM, LINE, accentOnDark } from "@/components/v2/theme";
```

Then, right after the `money()`/`when()` helpers (after line 43), replace the `statusOf`/`STATUS_LABEL`/`Filter`/`FILTERS` block (lines 45–64) with:

```tsx
type OrderStatus = "to_fulfil" | "shipped" | "pending_payment";

// One shape the whole page renders, regardless of source (orders table vs
// a still-clearing Stripe session that hasn't reached the table yet).
type AdminOrder = {
  id: string;
  ref: string;
  created: number; // unix seconds
  status: OrderStatus;
  amountTotal?: number;
  currency?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  shipName?: string | null;
  shipAddress?: ReturnType<typeof shippingDetails> extends infer T ? (T extends { address: infer A } ? A : never) : never;
  items: { description?: string; quantity?: number; amountTotal?: number; currency?: string }[];
  shippedAt?: string | null;
  shipCarrier?: string | null;
  shipTracking?: string | null;
  shipTrackingUrl?: string | null;
};

function fromOrderRow(o: OrderRow): AdminOrder {
  const ship = o.shipping as { name?: string | null; address?: AdminOrder["shipAddress"] } | null;
  return {
    id: o.id,
    ref: o.id,
    created: Math.floor(new Date(o.created_at).getTime() / 1000),
    status: o.status === "shipped" || o.status === "delivered" ? "shipped" : "to_fulfil",
    amountTotal: o.amount_total_cents,
    currency: o.currency,
    customerEmail: o.guest_email,
    shipName: ship?.name ?? null,
    shipAddress: ship?.address,
    items: o.items.map((i) => ({ description: i.description, quantity: i.quantity, amountTotal: i.amount_total, currency: i.currency })),
    shippedAt: o.shipped_at,
    shipCarrier: o.ship_carrier,
    shipTracking: o.ship_tracking,
    shipTrackingUrl: o.ship_tracking_url,
  };
}

function fromPendingSession(s: StripeSession): AdminOrder {
  const ship = shippingDetails(s);
  return {
    id: s.id,
    ref: s.client_reference_id || s.id,
    created: s.created ?? 0,
    status: "pending_payment",
    amountTotal: s.amount_total,
    currency: s.currency,
    customerName: s.customer_details?.name ?? undefined,
    customerEmail: s.customer_details?.email ?? undefined,
    customerPhone: s.customer_details?.phone ?? undefined,
    shipName: ship?.name,
    shipAddress: ship?.address,
    items: (s.line_items?.data ?? []).map((li) => ({ description: li.description, quantity: li.quantity, amountTotal: li.amount_total, currency: li.currency })),
  };
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  to_fulfil: "To fulfil",
  shipped: "Shipped",
  pending_payment: "Payment pending",
};

type Filter = OrderStatus | "all";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "to_fulfil", label: "To fulfil" },
  { key: "shipped", label: "Shipped" },
  { key: "pending_payment", label: "Pending" },
];
```

- [ ] **Step 2: Replace the data-loading block**

Replace lines 82–95 (from `const stripeConfigured = ...` through `orders.forEach((s) => counts[statusOf(s)]++);`) with:

```tsx
  const stripeConfigured = !!process.env.STRIPE_SECRET_KEY;
  const emailConfigured = !!process.env.RESEND_API_KEY;
  const stripeTest = (process.env.STRIPE_SECRET_KEY || "").startsWith("sk_test");
  const stripeBase = `https://dashboard.stripe.com${stripeTest ? "/test" : ""}`;

  const dbRows = await listOrdersForAdmin(100);
  const pendingSessions = stripeConfigured
    ? (await listCompletedSessions(100)).filter((s) => s.payment_status === "unpaid")
    : [];

  const orders: AdminOrder[] = [
    ...dbRows.map(fromOrderRow),
    ...pendingSessions.map(fromPendingSession),
  ].sort((a, b) => b.created - a.created);

  const counts = { to_fulfil: 0, shipped: 0, pending_payment: 0 };
  orders.forEach((o) => counts[o.status]++);
```

- [ ] **Step 3: Update the revenue calculation**

Replace lines 97–109 (the `revenue` block through `revenueLabel`) with:

```tsx
  const revenue: Record<string, number> = {};
  orders.forEach((o) => {
    if (o.status !== "pending_payment" && o.amountTotal && o.currency) {
      const cur = o.currency.toLowerCase();
      revenue[cur] = (revenue[cur] || 0) + o.amountTotal;
    }
  });
  const revenueLabel =
    Object.entries(revenue)
      .map(([cur, cents]) => money(cents, cur))
      .join("  ·  ") || money(0, "myr");
```

- [ ] **Step 4: Update the filter + list logic**

Replace lines 111–114 (`const activeFilter` / `const shown`) with:

```tsx
  const activeFilter: Filter = (["to_fulfil", "shipped", "pending_payment"] as string[]).includes(flash.filter ?? "")
    ? (flash.filter as Filter)
    : "all";
  const shown = activeFilter === "all" ? orders : orders.filter((o) => o.status === activeFilter);
```

- [ ] **Step 5: Update the render loop**

Replace the `{shown.map((s) => { ... })}` block (lines 247–384) — every reference to `s.` (a `StripeSession`) becomes the matching `AdminOrder` field, and `meta.shipped_at`/`meta.ship_carrier`/etc. become `o.shippedAt`/`o.shipCarrier`/etc. Also drop the `pi`/`stripeUrl` "Open in Stripe" link for DB-backed rows (only pending-payment rows still have a live Stripe session to deep-link to):

```tsx
            {shown.map((o) => {
              const st = o.status;
              const ref = o.ref;
              const a = o.shipAddress;
              const phone = o.customerPhone || "";
              const waDigits = phone.replace(/[^0-9]/g, "");
              const stripeUrl = st === "pending_payment" ? `${stripeBase}/payments` : null;
              const chip =
                st === "shipped"
                  ? { border: BRASS, color: accentOnDark }
                  : st === "pending_payment"
                    ? { border: LINE, color: SUB }
                    : { border: DATUM, color: DATUM };
              return (
                <section key={o.id} className="overflow-hidden rounded-2xl" style={{ background: SURFACE, border: `1px solid ${LINE}` }}>
                  {/* top row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4" style={{ borderBottom: `1px solid ${LINE}` }}>
                    <div>
                      <p className="text-sm" style={{ color: TEXT }}>{ref}</p>
                      <p className="mt-0.5 text-xs" style={{ color: SUB }}>{when(o.created)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="rounded-full px-3 py-1 text-[0.6rem] uppercase tracking-[0.2em]" style={{ border: `1px solid ${chip.border}`, color: chip.color }}>
                        {STATUS_LABEL[st]}
                      </span>
                      <div className="text-right">
                        <span className="block text-lg" style={{ fontFamily: display.style.fontFamily, color: accentOnDark }}>{money(o.amountTotal, o.currency)}</span>
                        {stripeUrl && (
                          <a href={stripeUrl} target="_blank" rel="noopener noreferrer" className="text-[0.62rem] uppercase tracking-[0.16em] underline" style={{ color: SUB }}>
                            Open in Stripe ↗
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-0 sm:grid-cols-2">
                    {/* customer */}
                    <div className="px-5 py-4" style={{ borderBottom: `1px solid ${LINE}` }}>
                      <p style={{ fontSize: "0.62rem", letterSpacing: "0.24em", textTransform: "uppercase", color: SUB }}>Customer</p>
                      <p className="mt-1.5 text-sm" style={{ color: TEXT }}>{o.customerName || "—"}</p>
                      {o.customerEmail && (
                        <a href={`mailto:${o.customerEmail}`} className="mt-0.5 block text-xs underline" style={{ color: SUB }}>
                          {o.customerEmail}
                        </a>
                      )}
                      {phone && (
                        <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noopener noreferrer" className="mt-0.5 block text-xs underline" style={{ color: SUB }}>
                          {phone} · WhatsApp ↗
                        </a>
                      )}
                    </div>
                    {/* address */}
                    <div className="px-5 py-4" style={{ borderBottom: `1px solid ${LINE}` }}>
                      <p style={{ fontSize: "0.62rem", letterSpacing: "0.24em", textTransform: "uppercase", color: SUB }}>Ship to</p>
                      {a?.line1 ? (
                        <p className="mt-1.5 text-xs leading-relaxed" style={{ color: TEXT }}>
                          {[o.shipName, a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(" "), [a.state, a.country].filter(Boolean).join(", ")]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      ) : (
                        <p className="mt-1.5 text-xs" style={{ color: SUB }}>No address collected</p>
                      )}
                    </div>
                  </div>

                  {/* items */}
                  <div className="px-5 py-4" style={{ borderBottom: `1px solid ${LINE}` }}>
                    <p style={{ fontSize: "0.62rem", letterSpacing: "0.24em", textTransform: "uppercase", color: SUB }}>Build</p>
                    <ul className="mt-1.5 flex flex-col gap-1">
                      {o.items.map((li, i) => (
                        <li key={i} className="flex items-baseline justify-between gap-4 text-sm" style={{ color: TEXT }}>
                          <span>
                            {li.description}
                            {li.quantity && li.quantity > 1 ? ` ×${li.quantity}` : ""}
                          </span>
                          <span className="shrink-0 text-xs" style={{ color: SUB }}>{money(li.amountTotal, li.currency || o.currency)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* fulfilment */}
                  <div className="px-5 py-4" style={{ background: SURFACE2 }}>
                    {st === "shipped" ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs leading-relaxed" style={{ color: SUB }}>
                          Shipped {o.shippedAt ? when(Math.floor(Date.parse(o.shippedAt) / 1000)) : ""}
                          {o.shipCarrier ? ` · ${o.shipCarrier}` : ""}
                          {o.shipTracking ? ` · ${o.shipTracking}` : ""}
                          {o.shipTrackingUrl ? (
                            <>
                              {" · "}
                              <a href={o.shipTrackingUrl} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: accentOnDark }}>
                                track ↗
                              </a>
                            </>
                          ) : null}
                        </p>
                        <ResendButton sessionId={o.id} sub={SUB} line={LINE} />
                      </div>
                    ) : st === "pending_payment" ? (
                      <p className="text-xs" style={{ color: SUB }}>
                        Bank payment still clearing (FPX can take a few minutes). It'll appear as &ldquo;To fulfil&rdquo; here automatically once it clears.
                      </p>
                    ) : (
                      <div className="flex flex-wrap items-end gap-2.5">
                      <form method="POST" action="/api/admin/ship" className="flex flex-1 flex-wrap items-end gap-2.5">
                        <input type="hidden" name="session_id" value={o.id} />
                        <div className="flex min-w-[7.5rem] flex-1 flex-col gap-1">
                          <label style={{ fontSize: "0.62rem", letterSpacing: "0.24em", textTransform: "uppercase", color: SUB }}>Courier</label>
                          <input name="carrier" placeholder="e.g. J&T / DHL" className="rounded-lg px-3 py-2 text-sm outline-none" style={{ background: BG, border: `1px solid ${LINE}`, color: TEXT }} />
                        </div>
                        <div className="flex min-w-[8.5rem] flex-1 flex-col gap-1">
                          <label style={{ fontSize: "0.62rem", letterSpacing: "0.24em", textTransform: "uppercase", color: SUB }}>Tracking no.</label>
                          <input name="tracking" placeholder="Optional" className="rounded-lg px-3 py-2 text-sm outline-none" style={{ background: BG, border: `1px solid ${LINE}`, color: TEXT }} />
                        </div>
                        <div className="flex min-w-[10rem] flex-[1.4] flex-col gap-1">
                          <label style={{ fontSize: "0.62rem", letterSpacing: "0.24em", textTransform: "uppercase", color: SUB }}>Tracking link</label>
                          <input name="tracking_url" type="url" placeholder="https:// (optional)" className="rounded-lg px-3 py-2 text-sm outline-none" style={{ background: BG, border: `1px solid ${LINE}`, color: TEXT }} />
                        </div>
                        <button
                          type="submit"
                          className="rounded-full px-5 py-2.5 text-[0.62rem] uppercase tracking-[0.18em]"
                          style={{ background: TEXT, color: BG }}
                        >
                          Mark shipped{emailConfigured ? " + email customer" : ""}
                        </button>
                      </form>
                      <ResendButton sessionId={o.id} sub={SUB} line={LINE} />
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
```

- [ ] **Step 6: Update the empty-state / "not configured" branch**

The `!stripeConfigured` branch (line 232–235) now also gates the DB read — replace it with:

```tsx
        {!stripeConfigured ? (
          <p className="mt-10 text-sm" style={{ color: DATUM }}>
            STRIPE_SECRET_KEY is not set — payment-pending orders can&rsquo;t be checked, and no new
            orders can be created (existing ones from the orders table below still show).
          </p>
        ) : orders.length === 0 ? (
```

(Leave the rest of that ternary chain — `orders.length === 0` / `shown.length === 0` / the map — as already updated in Steps 2–5.)

- [ ] **Step 7: Update the footer copy**

Replace the closing `<p>` (lines 389–394, "Orders live in Stripe…") with:

```tsx
        <p className="mt-10 text-center text-xs" style={{ color: SUB }}>
          Orders live in the MATNESS database, synced from Stripe the moment payment clears.
          Refunds &amp; disputes are handled in the{" "}
          <a href={`${stripeBase}/payments`} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: accentOnDark }}>
            Stripe Dashboard ↗
          </a>
        </p>
```

- [ ] **Step 8: Typecheck + lint**

Run: `bunx tsc --noEmit && bun run lint`
Expected: no errors. Fix any leftover reference to the old `s`/`meta`/`paymentIntentMeta`/`paymentIntentId` names — none should remain in this file.

- [ ] **Step 9: Manual check**

With both Stripe and the new Supabase project configured, visit `/admin`. Expected: paid test orders (from Task 16's manual check) show under "To fulfil" sourced from the `orders` table; if you have an unpaid FPX test session, it shows under "Payment pending" sourced from Stripe directly. Filter tabs and counts work.

- [ ] **Step 10: Commit**

```bash
git add src/app/admin/page.tsx
git commit -m "feat: /admin reads to-fulfil/shipped from the orders table"
```

---

### Task 18: `/api/admin/ship` persists to the `orders` table

Keeps the existing Stripe session fetch (needed to build the shipping email — `shippingEmail()` takes a full `StripeSession`), but persists fulfilment via `markShipped` instead of `setPaymentIntentMeta`.

**Files:**
- Modify: `src/app/api/admin/ship/route.ts`

- [ ] **Step 1: Swap the import and the persistence call**

Replace the import line:

```ts
import { getCheckoutSession, paymentIntentId, setPaymentIntentMeta } from "@/lib/stripe";
```

with:

```ts
import { getCheckoutSession } from "@/lib/stripe";
import { markShipped } from "@/lib/orders";
```

Then replace the bottom block:

```ts
  const pi = paymentIntentId(session);
  if (pi) {
    await setPaymentIntentMeta(pi, {
      shipped_at: new Date().toISOString(),
      ship_carrier: carrier,
      ship_tracking: tracking,
      ship_tracking_url: trackingUrl,
    });
  }
```

with:

```ts
  await markShipped(sessionId, { carrier, tracking, trackingUrl });
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manual check**

From `/admin`, mark a to-fulfil test order shipped with a courier + tracking number. Expected: redirected back to `/admin` with the "shipped" flash message, the customer receives the shipping email (if `RESEND_API_KEY` set), and the order now shows under "Shipped" (its `orders` row now has `status='shipped'`, `shipped_at` set — verify in Supabase Table Editor).

- [ ] **Step 4: Commit**

```bash
git add src/app/api/admin/ship/route.ts
git commit -m "feat: mark-shipped persists to the orders table instead of PI metadata"
```

---

### Task 19: `/api/admin/resend-confirmation` — no functional change needed, verify only

This route only re-sends an email using the live Stripe session (`getCheckoutSession` + `orderConfirmationEmail`) and updates the PI's `confirmation_email_at` metadata — it doesn't read fulfilment state, so it keeps working unmodified against orders now living in the `orders` table (the order's Stripe session still exists in Stripe regardless of the migration). Update only the confirmation-email marker to also touch the new table, for consistency with Task 16 Step 3.

**Files:**
- Modify: `src/app/api/admin/resend-confirmation/route.ts`

- [ ] **Step 1: Add the new-table marker alongside the existing PI metadata write**

Add the import:

```ts
import { markConfirmationEmailSent } from "@/lib/orders";
```

After the existing line `if (pi) await setPaymentIntentMeta(pi, { confirmation_email_at: new Date().toISOString() });`, add:

```ts
  await markConfirmationEmailSent(sessionId);
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manual check**

From `/admin`, click "Re-send confirmation" on an existing order. Expected: email re-sends, flash message shows, no errors in the dev server log.

- [ ] **Step 4: Commit**

```bash
git add src/app/api/admin/resend-confirmation/route.ts
git commit -m "feat: resend-confirmation also stamps the orders table marker"
```

---

## Phase 7 — Customer-facing order pages

### Task 20: Shared receipt component (factored out of `/thank-you`)

Both `/thank-you` and the new `/account/orders/[id]` need to render the same "items + total + ready-by" card. Factor it out once instead of duplicating.

**Files:**
- Create: `src/components/OrderReceiptCard.tsx`
- Modify: `src/app/thank-you/page.tsx` (use the shared component)

**Interfaces:**
- Produces: `export default function OrderReceiptCard(props: { items: { description?: string; quantity?: number; amountTotal?: number; currency?: string }[]; amountTotal?: number; currency?: string; readyBy?: string }): JSX.Element`

- [ ] **Step 1: Create the shared component**

```tsx
// src/components/OrderReceiptCard.tsx
import { BRASS, LINE, SUB, SURFACE, TEXT, accentOnDark, BG } from "@/components/v2/theme";

const SYMBOL: Record<string, string> = { myr: "RM", sgd: "S$", usd: "US$" };
function money(cents?: number, cur?: string): string {
  if (cents == null) return "";
  const sym = SYMBOL[(cur || "myr").toLowerCase()] || "";
  return `${sym} ${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export type ReceiptLine = { description?: string; quantity?: number; amountTotal?: number; currency?: string };

export default function OrderReceiptCard({
  items,
  amountTotal,
  currency,
  readyBy,
}: {
  items: ReceiptLine[];
  amountTotal?: number;
  currency?: string;
  readyBy?: string;
}) {
  const monoF = { fontFamily: "var(--v2-mono)" };
  const serif = { fontFamily: "var(--v2-display)" };
  return (
    <div className="mx-auto mt-9 w-full max-w-md overflow-hidden rounded-2xl text-left" style={{ border: `1px solid ${LINE}`, background: SURFACE }}>
      <div className="divide-y" style={{ borderColor: LINE }}>
        {items.map((li, i) => (
          <div key={i} className="flex items-start justify-between gap-4 p-4" style={{ borderColor: LINE }}>
            <div>
              <p className="text-sm leading-snug" style={{ color: TEXT }}>{li.description}</p>
              {li.quantity && li.quantity > 1 && (
                <p className="mt-0.5 text-[0.7rem] uppercase tracking-[0.16em]" style={{ ...monoF, color: SUB }}>Qty {li.quantity}</p>
              )}
            </div>
            <span className="shrink-0 text-sm" style={{ ...serif, color: TEXT }}>{money(li.amountTotal, li.currency || currency)}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between p-4" style={{ borderTop: `1px solid ${LINE}` }}>
        <span className="text-[0.7rem] uppercase tracking-[0.22em]" style={{ ...monoF, color: SUB }}>Total paid</span>
        <span className="text-xl" style={{ ...serif, color: accentOnDark }}>{money(amountTotal, currency)}</span>
      </div>
      {readyBy && (
        <div className="flex items-center justify-between p-4" style={{ borderTop: `1px solid ${LINE}`, background: BG }}>
          <span className="text-[0.7rem] uppercase tracking-[0.22em]" style={{ ...monoF, color: SUB }}>Ready by</span>
          <span className="text-sm" style={{ color: TEXT }}>{readyBy}</span>
        </div>
      )}
      <p className="sr-only">Brass accent {BRASS}</p>
    </div>
  );
}
```

- [ ] **Step 2: Use it from `/thank-you`**

In `src/app/thank-you/page.tsx`, add the import (after line 9):

```tsx
import OrderReceiptCard from "@/components/OrderReceiptCard";
```

Replace the inline receipt block (lines 112–135, from `{/* receipt */}` through its closing `</div>`) with:

```tsx
          <OrderReceiptCard
            items={lines.map((li) => ({ description: li.description, quantity: li.quantity, amountTotal: li.amount_total, currency: li.currency }))}
            amountTotal={session?.amount_total}
            currency={session?.currency}
            readyBy={deliveryWindow()}
          />
```

- [ ] **Step 3: Typecheck + lint**

Run: `bunx tsc --noEmit && bun run lint`
Expected: no errors.

- [ ] **Step 4: Manual check**

Revisit `/thank-you?session_id=...` for a known-paid test session (or re-trigger one). Expected: receipt renders identically to before the refactor.

- [ ] **Step 5: Commit**

```bash
git add src/components/OrderReceiptCard.tsx src/app/thank-you/page.tsx
git commit -m "refactor: extract OrderReceiptCard, shared by /thank-you and /account/orders/[id]"
```

---

### Task 21: `/account/orders` — list page

**Files:**
- Create: `src/app/account/orders/page.tsx`

**Interfaces:**
- Consumes: `createServerSupabase`, `listOrdersForCustomer` from `@/lib/orders`.

- [ ] **Step 1: Create the page**

```tsx
// src/app/account/orders/page.tsx
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { listOrdersForCustomer } from "@/lib/orders";
import { BG, TEXT, SUB, SURFACE, LINE, BRASS, DATUM, accentOnDark } from "@/components/v2/theme";
import AccountNav from "../AccountNav";

export const metadata: Metadata = {
  title: "My Orders — MATNESS",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

const SYMBOL: Record<string, string> = { myr: "RM", sgd: "S$", usd: "US$" };
function money(cents?: number, cur?: string): string {
  if (cents == null) return "";
  const sym = SYMBOL[(cur || "myr").toLowerCase()] || "";
  return `${sym} ${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

const STATUS_LABEL: Record<string, string> = {
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default async function OrdersPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/account/login");

  const orders = await listOrdersForCustomer(user.id);

  return (
    <main className="min-h-[100svh] px-4 pb-24 pt-8 sm:px-8" style={{ background: BG, color: TEXT }}>
      <div className="mx-auto w-full max-w-2xl">
        <AccountNav active="orders" />
        <h1 className="mt-6 text-2xl">My orders</h1>

        {orders.length === 0 ? (
          <p className="mt-10 text-sm" style={{ color: SUB }}>
            No orders yet.{" "}
            <Link href="/#configurator" className="underline" style={{ color: accentOnDark }}>Build your set →</Link>
          </p>
        ) : (
          <div className="mt-8 flex flex-col gap-4">
            {orders.map((o) => {
              const chip =
                o.status === "shipped" || o.status === "delivered"
                  ? { border: BRASS, color: accentOnDark }
                  : o.status === "cancelled"
                    ? { border: DATUM, color: DATUM }
                    : { border: LINE, color: SUB };
              return (
                <Link
                  key={o.id}
                  href={`/account/orders/${encodeURIComponent(o.id)}`}
                  className="flex items-center justify-between gap-4 rounded-2xl px-5 py-4 transition-colors"
                  style={{ background: SURFACE, border: `1px solid ${LINE}` }}
                >
                  <div>
                    <p className="text-sm" style={{ color: TEXT }}>
                      {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                    <p className="mt-1 text-xs" style={{ color: SUB }}>
                      {o.items.length} item{o.items.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full px-3 py-1 text-[0.6rem] uppercase tracking-[0.2em]" style={{ border: `1px solid ${chip.border}`, color: chip.color }}>
                      {STATUS_LABEL[o.status] ?? o.status}
                    </span>
                    <span className="text-sm" style={{ color: TEXT }}>{money(o.amount_total_cents, o.currency)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
```

- [ ] **Step 2: Typecheck + lint**

Run: `bunx tsc --noEmit && bun run lint`
Expected: no errors.

- [ ] **Step 3: Manual check**

Sign in as an account whose email matches a paid test order from Task 16/18 (or sign up with that email now — Task 11's link-guest-orders route should have already attached it, or run the signup flow again to trigger it). Expected: `/account/orders` lists it with the correct status chip.

- [ ] **Step 4: Commit**

```bash
git add src/app/account/orders/page.tsx
git commit -m "feat: /account/orders — customer order list"
```

---

### Task 22: `/account/orders/[id]` — detail/receipt + reorder

**Files:**
- Create: `src/app/account/orders/[id]/page.tsx`
- Create: `src/app/account/orders/[id]/ReorderButton.tsx`

**Interfaces:**
- Consumes: `getOrderById` from `@/lib/orders`; `OrderReceiptCard` from `@/components/OrderReceiptCard`; `addItem` from `@/lib/cart`.
- Access control: the route MUST verify `order.customer_id === session.user.id` before rendering — a logged-in user must never see another user's order by guessing an id.

- [ ] **Step 1: Create the page**

```tsx
// src/app/account/orders/[id]/page.tsx
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { getOrderById } from "@/lib/orders";
import { deliveryWindow } from "@/lib/pricing";
import { BG, TEXT, SUB, accentOnDark } from "@/components/v2/theme";
import OrderReceiptCard from "@/components/OrderReceiptCard";
import AccountNav from "../../AccountNav";
import ReorderButton from "./ReorderButton";

export const metadata: Metadata = {
  title: "Order Details — MATNESS",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/account/login");

  const order = await getOrderById(id);
  // Ownership check — never trust the URL alone. A missing order and someone
  // else's order both 404, so an attacker can't distinguish "doesn't exist"
  // from "exists but isn't yours."
  if (!order || order.customer_id !== user.id) notFound();

  return (
    <main className="min-h-[100svh] px-4 pb-24 pt-8 sm:px-8" style={{ background: BG, color: TEXT }}>
      <div className="mx-auto w-full max-w-md text-center">
        <AccountNav active="orders" />
        <p className="mt-8 text-xs" style={{ color: SUB }}>
          <Link href="/account/orders" style={{ color: accentOnDark }}>← All orders</Link>
        </p>
        <h1 className="mt-4 text-2xl">
          {order.id} · {STATUS_LABEL[order.status] ?? order.status}
        </h1>

        <OrderReceiptCard
          items={order.items.map((i) => ({ description: i.description, quantity: i.quantity, amountTotal: i.amount_total, currency: i.currency }))}
          amountTotal={order.amount_total_cents}
          currency={order.currency}
          readyBy={order.status === "processing" ? deliveryWindow(new Date(order.created_at)) : undefined}
        />

        {order.status === "shipped" && order.ship_tracking && (
          <p className="mt-4 text-sm" style={{ color: SUB }}>
            {order.ship_carrier} · {order.ship_tracking}
            {order.ship_tracking_url && (
              <>
                {" · "}
                <a href={order.ship_tracking_url} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: accentOnDark }}>track ↗</a>
              </>
            )}
          </p>
        )}

        <div className="mt-6">
          <ReorderButton items={order.items} currency={order.currency} />
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 2: Create the reorder button**

Reorder re-adds a simplified line item per order line — the original build's full configurator metadata (material/carType/coverage/colour) isn't stored per-item in the `orders` snapshot (only the Stripe line-item description/amount), so a "reorder" adds items priced at the snapshot's historical amount rather than re-deriving current pricing. This is the correct behavior: a reorder should charge what's shown, not silently reprice.

```tsx
// src/app/account/orders/[id]/ReorderButton.tsx
"use client";

import { useRouter } from "next/navigation";
import { addItem } from "@/lib/cart";
import type { OrderItemSnapshot } from "@/lib/orders";
import type { CurrencyCode } from "@/lib/pricing";
import { TEXT, BG } from "@/components/v2/theme";

export default function ReorderButton({ items, currency }: { items: OrderItemSnapshot[]; currency: string }) {
  const router = useRouter();

  const reorder = () => {
    items.forEach((li, i) => {
      addItem(
        {
          id: `reorder-${Date.now()}-${i}`,
          name: li.description,
          priceCents: li.amount_total,
          currency: currency.toUpperCase() as CurrencyCode,
          meta: {
            vehicle: "Reorder — confirm vehicle details at checkout",
            material: "",
            carType: "",
            layer: null,
            coverage: "",
          },
        },
        li.quantity
      );
    });
    router.push("/#configurator");
  };

  return (
    <button
      type="button"
      onClick={reorder}
      className="rounded-full px-6 py-3 text-[0.72rem] uppercase tracking-[0.18em]"
      style={{ background: TEXT, color: BG }}
    >
      Reorder
    </button>
  );
}
```

- [ ] **Step 3: Typecheck + lint**

Run: `bunx tsc --noEmit && bun run lint`
Expected: no errors.

- [ ] **Step 4: Manual check**

From `/account/orders`, open the test order's detail page. Expected: receipt matches `/thank-you`'s layout; visiting another user's order id (or a nonexistent one) 404s. Click "Reorder" → lands on `/#configurator` with the cart badge showing the re-added item count (open the cart drawer to confirm).

- [ ] **Step 5: Commit**

```bash
git add src/app/account/orders/[id]
git commit -m "feat: /account/orders/[id] — receipt detail + reorder"
```

---

### Task 23: Header "Account" link

**Files:**
- Modify: `src/components/Header.tsx`

**Interfaces:**
- No new component — a plain link. Session-awareness is handled by `src/middleware.ts` (Task 8), which already redirects `/account/orders` to `/account/login?next=/account/orders` when signed out, so the header link itself can be static.

- [ ] **Step 1: Add the account icon next to Cart**

In `src/components/Header.tsx`, replace the actions block (lines 69–79):

```tsx
        <div className="flex items-center gap-2 sm:gap-3">
          <Cart />
          <WhatsAppButton
            location="header"
            message={hero.quoteMessage}
            className="!px-4 !py-2.5 !text-sm"
          >
            <span className="hidden sm:inline">Get a Quote</span>
            <span className="sm:hidden">Quote</span>
          </WhatsAppButton>
        </div>
```

with:

```tsx
        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href="/account/orders"
            aria-label="My account"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
              overLightHero ? "border-stone-300 text-stone-700" : "border-border text-muted-foreground"
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6" />
            </svg>
          </a>
          <Cart />
          <WhatsAppButton
            location="header"
            message={hero.quoteMessage}
            className="!px-4 !py-2.5 !text-sm"
          >
            <span className="hidden sm:inline">Get a Quote</span>
            <span className="sm:hidden">Quote</span>
          </WhatsAppButton>
        </div>
```

- [ ] **Step 2: Typecheck + lint**

Run: `bunx tsc --noEmit && bun run lint`
Expected: no errors.

- [ ] **Step 3: Manual check**

Signed out: click the header account icon → lands on `/account/login`. Signed in: click it → lands on `/account/orders`.

- [ ] **Step 4: Build**

Run: `bun run build`
Expected: build succeeds (validates the whole app — all phases — compiles together).

- [ ] **Step 5: Commit**

```bash
git add src/components/Header.tsx
git commit -m "feat: header account icon linking to /account/orders"
```

---

## Self-Review Notes

- **Spec coverage:** Phase 1 = popup + promo (spec: welcome-gift design, unchanged). Auth method/scope decisions from `2026-07-20-customer-accounts-orders-design.md` → Task 6 (new project, official SDK), Tasks 11–14 (email+password signup/login/reset/profile). Guest checkout stays optional → no changes anywhere in `Cart.tsx`/`/api/checkout` beyond the Phase-1 promo wiring and the Task 15 metadata stamp. Guest↔account linking both directions → Task 9 (`findAuthUserIdByEmail` inside `upsertOrderFromSession`, the checkout-time direction) + Task 11 (`link-guest-orders` route, the signup-time direction). New separate Supabase project → Task 6/`.env.example`, never touches `NEXT_PUBLIC_SUPABASE_URL`. Admin migration → Tasks 17–19. Customer order actions (list+status, receipt, reorder, edit profile) → Tasks 21, 22, 14 respectively.
- **No test framework:** verification uses `tsc`/`lint`/`build`/manual per Global Constraints, consistent with Phase 1's existing convention.
- **Type consistency:** `OrderRow`/`OrderStatus`/`OrderItemSnapshot` (Task 9) are the exact names consumed in Tasks 16–22. `ProfileRow`/`ShippingAddress` (Task 10) match Task 14's usage. `createBrowserSupabase`/`createServerSupabase` (Task 7) are the exact names used by every auth page (Tasks 11–14, 21, 22) and `src/middleware.ts` (Task 8, which inlines its own `createServerClient` call per Supabase's documented middleware pattern rather than reusing Task 7's helpers, since middleware needs the request/response cookie API, not `next/headers`).
- **RLS/security:** every new table access (Tasks 9, 10) is service-role-only; every account/order route (Tasks 14, 21, 22) resolves the user id from `createServerSupabase().auth.getUser()`, never from client input — Task 22 additionally checks `order.customer_id === user.id` before rendering (ownership check, 404 on mismatch, not 403 — avoids confirming an order id exists to a non-owner).
- **Admin regression risk (Task 17):** flagged and deliberately handled — "payment pending" sessions aren't yet in `orders` (webhook only fires on paid), so that one bucket keeps reading Stripe directly via the unchanged `listCompletedSessions`, normalized into the same `AdminOrder` shape as DB rows so the JSX doesn't fork.
- **Idempotency (Task 9/16):** `upsertOrderFromSession` is insert-only (checks existence first) specifically so a Stripe webhook retry can never overwrite fulfilment fields `/admin` already wrote — called out in Global Constraints and re-verified in Task 16 Step 5's manual check description.
