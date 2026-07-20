# Migrate Customer Accounts + Orders from Supabase to Neon Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the never-configured Supabase backend (Auth + Postgres) for the customer-accounts-orders feature with Neon Postgres + Neon Managed Better Auth, already provisioned via the Vercel Marketplace (`neon-carmine-castle`, connected to the `matness` Vercel project, env vars present in all three environments).

**Architecture:** `src/lib/orders.ts` and `src/lib/profiles.ts` keep their exact current exported function signatures — only their internals change, from PostgREST-over-`fetch` to parameterized SQL via `@neondatabase/serverless`'s `neon()` tagged template. This means `/admin`, the webhook, and every order page need zero changes. Auth swaps from `@supabase/supabase-js`/`@supabase/ssr` to `@neondatabase/auth`: a single `auth` server instance (from `createNeonAuth()`) provides `auth.middleware()`, `auth.handler()` (mounted at a new `/api/auth/[...path]` catch-all route), and `auth.getSession()` (replaces `createServerSupabase().auth.getUser()` everywhere); a single `authClient` (from `createAuthClient()`) provides the client-side calls (`signUp.email`, `signIn.email`, `changePassword`, `requestPasswordReset`, `resetPassword`, `signOut`) that the existing custom-styled forms call instead of the old Supabase equivalents. `orders.customer_id`/`profiles.id` repoint from `auth.users(id)` to `neon_auth."user"(id)` — confirmed live via `psql` against the actual provisioned database (uuid PK, unique email), not guessed.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Tailwind v3, Bun. New dependency pair: `@neondatabase/auth` + `@neondatabase/serverless`, replacing `@supabase/supabase-js` + `@supabase/ssr` one-for-one. Everything else (Stripe, Resend) stays zero-SDK REST, unchanged.

## Global Constraints

- **No test framework exists in this repo** (scripts are only `dev`/`build`/`start`/`lint`; `lint` is known-broken, pre-existing, unrelated — do not attempt to fix it). Verification per task = `bunx tsc --noEmit` (typecheck), `bun run build`, and — critically, unlike the original Supabase implementation — **live verification is now possible**, since the Neon database genuinely exists. Use `psql "$DATABASE_URL" -c "..."` for direct inspection and real signup/login/reset round-trips via `bun run dev` wherever a task's manual-check step says so.
- **Package manager is Bun** (`bun.lock`). Use `bun add`, `bun run <script>`, `bunx <bin>`.
- **Exactly one new dependency pair**: `@neondatabase/auth` + `@neondatabase/serverless`. Remove `@supabase/supabase-js` + `@supabase/ssr` in the same task that adds the replacements (Task 1) — don't let both pairs coexist across multiple commits.
- **Confirmed live schema facts — do not re-derive, do not deviate:**
  - `neon_auth."user"` columns: `id uuid primary key default gen_random_uuid()`, `name text not null`, `email text not null unique`, `emailVerified boolean not null`, plus fields this feature does not use (`image`, `createdAt`, `updatedAt`, `role`, `banned`, `banReason`, `banExpires`).
  - `neon_auth.session`, `neon_auth.account` also exist, managed entirely by Better Auth — never written to directly by this codebase.
  - The `neon_auth` schema and its tables already exist in the live database (Neon Auth is enabled by default on this project) — Task 1 only creates `public.orders`/`public.profiles`, never touches `neon_auth.*`.
- **`orders.customer_id uuid references neon_auth."user"(id) on delete set null`**, **`profiles.id uuid references neon_auth."user"(id) on delete cascade`** — exact FK targets, confirmed live, not assumed.
- **Preserve two specific correctness properties from the code being replaced** (both were real bugs found and fixed in the original implementation's review — the rewrite must not reintroduce them):
  1. `upsertOrderFromSession` is insert-only / idempotent: check whether the row exists before inserting; if it does, return `true` without touching it. A Stripe webhook retry must never overwrite fulfilment fields (`status`, `shipped_at`, etc.) that `/admin` may have already written.
  2. `linkGuestOrdersToCustomer` does an exact, case-insensitive email match — `guest_email` is always stored lower-cased at write time, compared against `email.toLowerCase()`. Never a pattern/wildcard match.
- **Exact Better Auth client method names** (confirmed by installing `@neondatabase/auth` in a scratch directory and reading its actual `.d.mts` files — not docs, not guessed):
  - `authClient.signUp.email({ email, name, password, image?, callbackURL? })` — **`name` is required**, not optional.
  - `authClient.signIn.email({ email, password, callbackURL?, rememberMe? })`
  - `authClient.signOut()`
  - `authClient.requestPasswordReset({ email, redirectTo? })` — sends the reset email (replaces Supabase's `resetPasswordForEmail`).
  - `authClient.resetPassword({ newPassword, token })` — consumes the token (read from the reset-password page's `?token=` URL query param) and sets the new password (replaces Supabase's `updateUser({password})` on the reset-link landing page).
  - `authClient.changePassword({ newPassword, currentPassword, revokeOtherSessions? })` — **requires the current password**, unlike Supabase's `updateUser({password})` which didn't. The profile page's password-change form gains a "Current password" field as a direct consequence.
  - `authClient.getSession()` / `authClient.useSession()` — client-side session read (not used by this plan; server-side `auth.getSession()` covers every need).
- **Exact Better Auth server API** (same source):
  - `createNeonAuth({ baseUrl, cookies: { secret } })` returns a single `auth` object with `auth.middleware({ loginUrl })`, `auth.handler()` (returns `{GET,POST,PUT,DELETE,PATCH}`), and `auth.getSession()` (returns `{ data: { user, session } | null }` — `session.user.id`/`.email`/`.name`).
  - Server components/route handlers calling `auth.getSession()` must set `export const dynamic = "force-dynamic"` (all affected pages already do).
  - `cookies.secret` must be ≥32 characters — generated via `openssl rand -base64 32`, stored as `NEON_AUTH_COOKIE_SECRET`.
- **`@neondatabase/serverless` usage**: `import { neon } from "@neondatabase/serverless"; const sql = neon(process.env.DATABASE_URL!); const rows = await sql\`SELECT ... WHERE id = ${id}\`;` — parameters are safely bound (never string-concatenated). For `jsonb` columns, pass `JSON.stringify(value)` and cast explicitly with `::jsonb` in the query (e.g. `${JSON.stringify(items)}::jsonb`) — this is the safe, driver-agnostic pattern and avoids relying on implicit type coercion. Rows returned from `jsonb` columns are already parsed into JS values by the driver — never manually `JSON.parse` a read result.
- **Hydration safety, theme tokens, portal CSS-var scoping** — same rules as the original plan (`src/components/v2/theme.ts` tokens only, no new color constants; the `/account/*` pages' existing `--v2-*` root style setup is untouched by this migration).

---

### Task 1: Dependencies, schema, and environment

Swap the dependency pair, generate the session-cookie secret, and stand up `public.orders`/`public.profiles` in the live database — the foundation every later task builds on.

**Files:**
- Modify: `package.json`, `bun.lock` (via `bun remove`/`bun add`)
- Modify: `.env.example`
- Create: `neon/schema.sql`
- Delete: `supabase/schema.sql`

**Interfaces:**
- Produces: live `public.orders` and `public.profiles` tables in the Neon database referenced by `DATABASE_URL`; `NEON_AUTH_COOKIE_SECRET` set in Vercel (Production, Preview, Development) and in local `.env.local`.

- [ ] **Step 1: Swap dependencies**

Run:
```bash
bun remove @supabase/supabase-js @supabase/ssr
bun add @neondatabase/auth @neondatabase/serverless
```
Expected: `package.json`'s `dependencies` no longer lists the two Supabase packages; lists `@neondatabase/auth` and `@neondatabase/serverless` instead.

- [ ] **Step 2: Generate and store the session-cookie secret**

Run:
```bash
SECRET=$(openssl rand -base64 32)
echo "Generated secret (do not print in commit messages or logs): ${#SECRET} chars"
printf '%s' "$SECRET" | vercel env add NEON_AUTH_COOKIE_SECRET production
printf '%s' "$SECRET" | vercel env add NEON_AUTH_COOKIE_SECRET preview
printf '%s' "$SECRET" | vercel env add NEON_AUTH_COOKIE_SECRET development
```
Then append the same value to local `.env.local`:
```bash
echo "NEON_AUTH_COOKIE_SECRET=$SECRET" >> .env.local
```
Expected: `vercel env ls` now lists `NEON_AUTH_COOKIE_SECRET` for Production, Preview, Development; local `.env.local` has it too.

- [ ] **Step 3: Create `neon/schema.sql`**

```sql
-- MATNESS orders + profiles schema (Neon).
-- Run once against the live database (this project's Neon Auth already
-- provides the neon_auth.* tables — never create or modify those here).

create table public.profiles (
  id uuid primary key references neon_auth."user"(id) on delete cascade,
  name text,
  phone text,
  shipping_address jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- No RLS / policies: this app never queries Postgres directly from the
-- client. Every read/write goes through server-only code (API routes,
-- Server Components) using DATABASE_URL, which is never exposed client-side.

create table public.orders (
  id text primary key, -- Stripe checkout session id (cs_...)
  customer_id uuid references neon_auth."user"(id) on delete set null,
  guest_email text not null,
  customer_name text,
  customer_phone text,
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

create index orders_customer_id_idx on public.orders (customer_id);
create index orders_guest_email_idx on public.orders (lower(guest_email));
```

- [ ] **Step 4: Run the schema against the live database**

```bash
source .env.local
psql "$DATABASE_URL" -f neon/schema.sql
psql "$DATABASE_URL" -c "\dt public.*"
```
Expected: `\dt public.*` lists `profiles` and `orders`.

- [ ] **Step 5: Delete the old schema file**

```bash
rm supabase/schema.sql
rmdir supabase 2>/dev/null || true
```

- [ ] **Step 6: Update `.env.example`**

Replace the entire `# --- Customer accounts + orders (NEW, SEPARATE Supabase project) ---` block (and its three `NEXT_PUBLIC_ACCOUNTS_SUPABASE_*`/`ACCOUNTS_SUPABASE_SERVICE_ROLE_KEY` lines) with:

```
# --- Customer accounts + orders (Neon, via Vercel Marketplace) -------------
# Provisioned through `vercel integration add neon` — DATABASE_URL and the
# other Neon/Postgres vars below are auto-populated in Vercel (Production,
# Preview, Development) by that integration; run `vercel env pull` locally.
# Neon Auth (Managed Better Auth) is enabled by default on the project and
# provides its own neon_auth.* tables — nothing to configure for those.
#
#   DATABASE_URL           pooled Postgres connection string (used by
#                          src/lib/orders.ts / profiles.ts via @neondatabase/serverless)
#   NEON_AUTH_BASE_URL     auto-provided — the upstream Neon Auth service URL
#   NEON_AUTH_COOKIE_SECRET  generate with `openssl rand -base64 32` (>=32 chars),
#                          set via `vercel env add NEON_AUTH_COOKIE_SECRET <env>`
#                          for each of production/preview/development. Signs
#                          the session cookie — rotating it logs everyone out.
DATABASE_URL=
NEON_AUTH_BASE_URL=
NEON_AUTH_COOKIE_SECRET=
```

- [ ] **Step 7: Typecheck**

Run: `bunx tsc --noEmit`
Expected: errors referencing `@/lib/supabase/*` imports (those files still exist and are still imported everywhere at this point — this is expected until Tasks 2–15 land; do not attempt to fix them in this task). Confirm the ONLY errors are missing-module/unresolved-import errors related to Supabase packages no longer being installed, nothing else.

- [ ] **Step 8: Commit**

```bash
git add package.json bun.lock .env.example neon/schema.sql
git rm supabase/schema.sql
git commit -m "feat: swap Supabase deps for Neon, create orders/profiles schema in the live DB"
```

---

### Task 2: Server-side auth instance (`src/lib/auth/server.ts`)

**Files:**
- Create: `src/lib/auth/server.ts`

**Interfaces:**
- Produces: `export const auth: NeonAuth` — a single instance used by middleware (Task 4), the catch-all API route (Task 5), and every server component/route handler that needs the current user (Tasks 14–15).

- [ ] **Step 1: Create the file**

```ts
// src/lib/auth/server.ts
import { createNeonAuth } from "@neondatabase/auth/next/server";

/** Single Neon Auth server instance — middleware, the /api/auth catch-all
 * route, and every server-side session read all use this same object. */
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET!,
  },
});
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no NEW errors introduced by this file (pre-existing Supabase-import errors from Task 1 are unaffected until later tasks).

- [ ] **Step 3: Commit**

```bash
git add src/lib/auth/server.ts
git commit -m "feat: Neon Auth server instance (auth.middleware/handler/getSession)"
```

---

### Task 3: Client-side auth client (`src/lib/auth/client.ts`)

**Files:**
- Create: `src/lib/auth/client.ts`

**Interfaces:**
- Produces: `export const authClient` — used by every `/account/*` client form (Tasks 9–13).

- [ ] **Step 1: Create the file**

```ts
// src/lib/auth/client.ts
"use client";

import { createAuthClient } from "@neondatabase/auth/next";

/** Single browser auth client — every /account/* form calls this instead
 * of constructing its own. Talks to /api/auth/* (Task 5) same-origin. */
export const authClient = createAuthClient();
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no new errors from this file.

- [ ] **Step 3: Commit**

```bash
git add src/lib/auth/client.ts
git commit -m "feat: Neon Auth browser client"
```

---

### Task 4: Middleware rewrite (`src/middleware.ts`)

Replaces the hand-rolled `@supabase/ssr` cookie-forwarding middleware (including the just-added "unconfigured → redirect home" safety guard, no longer needed since the database is provisioned in every environment) with Better Auth's built-in helper.

**Files:**
- Modify: `src/middleware.ts` (full rewrite)

**Interfaces:**
- Consumes: `auth` from `@/lib/auth/server` (Task 2).

- [ ] **Step 1: Replace the entire file**

**Correction (found during implementation, verified against the installed package's source — `dist/next/server/index.mjs`):** `auth.middleware()`'s public config only accepts `loginUrl`; the routes it treats as public are a hardcoded internal `SKIP_ROUTES` list built around Better Auth's OWN default route names (`/auth/sign-in`, `/auth/sign-up`, `/auth/forgot-password`, `/api/auth`, ...) — it has no way to allow-list this app's custom paths (`/account/signup`, `/account/forgot-password`, `/account/reset-password`). `checkSessionRequired()` only special-cases `pathname.startsWith(loginUrl)` beyond that hardcoded list. Combined with the broad matcher below, this would have gated the **entire site** (home, product pages, everything) behind login for signed-out visitors, and still redirected our own signup/forgot-password/reset-password pages — a severe regression, not a refinement.

**Fix:** don't run Better Auth's middleware on any route except the two page trees that actually require auth. Since the matcher controls which requests even invoke the middleware function at all, routes outside it are never touched — `/account/login`, `/account/signup`, `/account/forgot-password`, `/account/reset-password`, and the rest of the site are simply never routed through this middleware, so `SKIP_ROUTES`'s limitations become irrelevant for them.

```ts
// src/middleware.ts
import { auth } from "@/lib/auth/server";

export default auth.middleware({ loginUrl: "/account/login" });

export const config = {
  matcher: ["/account/orders/:path*", "/account/profile/:path*"],
};
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors from this file.

- [ ] **Step 3: Build**

Run: `bun run build`
Expected: succeeds; `ƒ Middleware` line appears in the route summary (matches the old middleware's presence).

- [ ] **Step 4: Manual check**

With `bun run dev` running:
```bash
curl -s -o /dev/null -w 'home -> %{http_code}\n' http://localhost:3000/
curl -s -o /dev/null -w 'account/login -> %{http_code}\n' http://localhost:3000/account/login
curl -s -o /dev/null -w 'account/signup -> %{http_code}\n' http://localhost:3000/account/signup
curl -s -o /dev/null -w 'account/forgot-password -> %{http_code}\n' http://localhost:3000/account/forgot-password
curl -s -o /dev/null -w 'account/orders (signed out) -> %{http_code} %{redirect_url}\n' http://localhost:3000/account/orders
curl -s -o /dev/null -w 'account/profile (signed out) -> %{http_code} %{redirect_url}\n' http://localhost:3000/account/profile
```
Expected: `home`, `account/login`, `account/signup`, `account/forgot-password` all `200` (never touched by this middleware — the matcher doesn't include them). `/account/orders` and `/account/profile` redirect (`307`/`302`) to `/account/login` — this may 500 instead of redirecting if it needs the `/api/auth/[...path]` route (Task 5) to exist first; if so, STOP and report rather than guessing a fix — re-read the error to confirm that's genuinely the cause before concluding it's expected.

- [ ] **Step 5: Commit**

```bash
git add src/middleware.ts
git commit -m "feat: replace hand-rolled Supabase middleware with auth.middleware()"
```

---

### Task 5: Auth API catch-all route (`src/app/api/auth/[...path]/route.ts`)

New file — did not exist under the Supabase implementation. Mounts Better Auth's request handler, which every `authClient` call (Task 3) talks to same-origin.

**Files:**
- Create: `src/app/api/auth/[...path]/route.ts`

**Interfaces:**
- Consumes: `auth` from `@/lib/auth/server` (Task 2).
- Produces: `GET/POST/PUT/DELETE/PATCH /api/auth/*` — the full Better Auth REST surface (sign-up, sign-in, sign-out, password reset, session, etc.).

- [ ] **Step 1: Create the route**

```ts
// src/app/api/auth/[...path]/route.ts
import { auth } from "@/lib/auth/server";

export const { GET, POST, PUT, DELETE, PATCH } = auth.handler();
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors from this file.

- [ ] **Step 3: Build**

Run: `bun run build`
Expected: succeeds; `/api/auth/[...path]` appears in the route list.

- [ ] **Step 4: Manual check — re-run Task 4's curl checks now that this route exists**

```bash
curl -s -o /dev/null -w 'account/orders (signed out) -> %{http_code} %{redirect_url}\n' http://localhost:3000/account/orders
curl -s -o /dev/null -w 'account/login -> %{http_code}\n' http://localhost:3000/account/login
curl -s http://localhost:3000/api/auth/get-session
```
Expected: `/account/orders` still redirects (302/307) to `/account/login` since Task 14 hasn't updated that page's own session check yet — that's fine, it's still reading the OLD `createServerSupabase()` at this point in the plan and will simply fail closed (treats "no session" as unauthenticated, which is safe); `/account/login` now returns `200` cleanly; `/api/auth/get-session` returns a JSON response (likely `null`/empty session, not an error) — confirms the handler is live and talking to the real Neon Auth backend.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/auth/
git commit -m "feat: mount Neon Auth's request handler at /api/auth/[...path]"
```

---

### Task 6: Delete the old Supabase client wrappers

**Files:**
- Delete: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`

- [ ] **Step 1: Delete the directory**

```bash
rm -rf src/lib/supabase
```

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: errors now appear in every file still importing `@/lib/supabase/client` or `@/lib/supabase/server` — confirm the error list matches exactly: `src/app/account/signup/SignupForm.tsx`, `src/app/account/login/LoginForm.tsx`, `src/app/account/forgot-password/page.tsx`, `src/app/account/reset-password/ResetPasswordForm.tsx`, `src/app/account/profile/ProfileForm.tsx`, `src/app/account/AccountNav.tsx`, `src/app/account/profile/page.tsx`, `src/app/account/orders/page.tsx`, `src/app/account/orders/[id]/page.tsx`, `src/app/api/account/profile/route.ts`, `src/app/api/account/link-guest-orders/route.ts`. These are resolved by Tasks 9–15. If any OTHER file also errors, STOP and report — it means something imports the Supabase wrappers that this plan didn't account for.

- [ ] **Step 3: Commit**

```bash
git add -A src/lib/supabase
git commit -m "chore: remove the old Supabase client wrappers"
```

---

### Task 7: Rewrite `src/lib/orders.ts` on `@neondatabase/serverless`

The most important task in this plan — preserves the two correctness properties called out in Global Constraints (insert-only idempotency, exact-match email linking) while swapping the entire transport layer.

**Files:**
- Modify: `src/lib/orders.ts` (full rewrite of internals; exported types/signatures unchanged)

**Interfaces:**
- Produces (unchanged from before): `OrderStatus`, `OrderItemSnapshot`, `OrderRow`, `ordersConfigured()`, `findAuthUserIdByEmail(email)`, `upsertOrderFromSession(session, promoCode)`, `listOrdersForAdmin(limit?)`, `getOrderById(id)`, `listOrdersForCustomer(customerId)`, `markShipped(id, ship)`, `markConfirmationEmailSent(id)`, `linkGuestOrdersToCustomer(email, customerId)`.

- [ ] **Step 1: Replace the file**

```ts
// src/lib/orders.ts
/* Orders table — parameterized SQL against the Neon Postgres database via
 * @neondatabase/serverless. NEVER import this from client code (DATABASE_URL
 * is server-only). */

import { neon } from "@neondatabase/serverless";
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
  customer_name: string | null;
  customer_phone: string | null;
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

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return neon(url);
}

export function ordersConfigured(): boolean {
  return !!process.env.DATABASE_URL;
}

/** Look up an existing account by email in neon_auth.user. Used to auto-link
 * a paid order to an account that already exists at checkout time. */
export async function findAuthUserIdByEmail(email: string): Promise<string | null> {
  const sql = db();
  if (!sql) return null;
  try {
    const rows = await sql`
      select id from neon_auth."user" where lower(email) = lower(${email}) limit 1
    `;
    return (rows[0] as { id: string } | undefined)?.id ?? null;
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
  const sql = db();
  if (!sql) return false;
  const email = session.customer_details?.email;
  if (!email || !session.id) return false;

  try {
    const existing = await sql`select id from public.orders where id = ${session.id} limit 1`;
    if (existing.length > 0) return true; // already recorded — idempotent no-op

    const customerId = await findAuthUserIdByEmail(email);
    const items: OrderItemSnapshot[] = (session.line_items?.data ?? []).map((li) => ({
      description: li.description || "Bespoke leather mats",
      quantity: li.quantity ?? 1,
      amount_total: li.amount_total ?? 0,
      currency: (li.currency || session.currency || "myr").toLowerCase(),
    }));

    await sql`
      insert into public.orders (
        id, customer_id, guest_email, customer_name, customer_phone, status,
        amount_total_cents, currency, items, shipping, promo_code,
        stripe_payment_intent_id
      ) values (
        ${session.id}, ${customerId}, ${email.toLowerCase()},
        ${session.customer_details?.name ?? null}, ${session.customer_details?.phone ?? null},
        'processing', ${session.amount_total ?? 0}, ${(session.currency || "myr").toLowerCase()},
        ${JSON.stringify(items)}::jsonb, ${JSON.stringify(shippingDetails(session))}::jsonb,
        ${promoCode}, ${paymentIntentId(session)}
      )
    `;
    return true;
  } catch (e) {
    console.error("[orders] upsertOrderFromSession failed", e);
    return false;
  }
}

/** Newest-first, for /admin. */
export async function listOrdersForAdmin(limit = 100): Promise<OrderRow[]> {
  const sql = db();
  if (!sql) return [];
  try {
    const rows = await sql`
      select * from public.orders order by created_at desc limit ${limit}
    `;
    return rows as OrderRow[];
  } catch {
    return [];
  }
}

export async function getOrderById(id: string): Promise<OrderRow | null> {
  const sql = db();
  if (!sql) return null;
  try {
    const rows = await sql`select * from public.orders where id = ${id} limit 1`;
    return (rows[0] as OrderRow | undefined) ?? null;
  } catch {
    return null;
  }
}

/** Scoped to one customer — the caller MUST have resolved customerId from a
 * verified session, never from client input. */
export async function listOrdersForCustomer(customerId: string): Promise<OrderRow[]> {
  const sql = db();
  if (!sql) return [];
  try {
    const rows = await sql`
      select * from public.orders where customer_id = ${customerId} order by created_at desc
    `;
    return rows as OrderRow[];
  } catch {
    return [];
  }
}

export async function markShipped(
  id: string,
  ship: { carrier: string; tracking: string; trackingUrl: string }
): Promise<boolean> {
  const sql = db();
  if (!sql) return false;
  try {
    await sql`
      update public.orders set
        status = 'shipped',
        shipped_at = now(),
        ship_carrier = ${ship.carrier},
        ship_tracking = ${ship.tracking},
        ship_tracking_url = ${ship.trackingUrl}
      where id = ${id}
    `;
    return true;
  } catch {
    return false;
  }
}

export async function markConfirmationEmailSent(id: string): Promise<void> {
  const sql = db();
  if (!sql) return;
  try {
    await sql`update public.orders set confirmation_email_at = now() where id = ${id}`;
  } catch {
    /* best-effort marker only — never block the email send over this */
  }
}

/** Guest -> account linking, the signup-time direction. Exact, case-insensitive
 * match: guest_email is stored lower-cased at write time, compared against
 * email.toLowerCase() — never a pattern/wildcard match (see Global
 * Constraints — this property was a real bug in an earlier implementation). */
export async function linkGuestOrdersToCustomer(email: string, customerId: string): Promise<void> {
  const sql = db();
  if (!sql) return;
  try {
    await sql`
      update public.orders set customer_id = ${customerId}
      where customer_id is null and guest_email = ${email.toLowerCase()}
    `;
  } catch {
    /* best-effort — worst case the buyer's older guest order stays unlinked */
  }
}
```

Note: `markShipped` previously returned `res.ok` from the PostgREST PATCH response even on a no-op match (0 rows affected still returns 200 from PostgREST). The SQL `UPDATE` here has the same semantic: it returns successfully even if `id` doesn't match any row (0 rows updated, no error thrown) — behavior is preserved, not changed.

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors from this file (some other files will still error per Task 6's expected list, until later tasks).

- [ ] **Step 3: Manual verification against the live database**

```bash
source .env.local
psql "$DATABASE_URL" -c "select count(*) from public.orders;"
```
Then, with `bun run dev` running and a way to trigger `upsertOrderFromSession` (this requires a real Stripe webhook event, which isn't available standalone in this task — defer full end-to-end testing to Task 16's live smoke test). For THIS task, verify correctness by direct SQL instead:
```bash
psql "$DATABASE_URL" -c "insert into public.orders (id, guest_email, amount_total_cents) values ('test_idempotency', 'jane_doe@example.com', 10000);"
psql "$DATABASE_URL" -c "select id, guest_email, customer_id from public.orders where id = 'test_idempotency';"
psql "$DATABASE_URL" -c "delete from public.orders where id = 'test_idempotency';"
```
Confirm the row inserts and the `guest_email` filter logic (used by `linkGuestOrdersToCustomer`) would exact-match `jane_doe@example.com` but NOT a different email like `janexdoe@example.com` — reason through this from the query (`where ... guest_email = ${email.toLowerCase()}` is a literal `=`, not `LIKE`/`ILIKE`, so this holds structurally; no need to fabricate a second customer row to prove it).

- [ ] **Step 4: Commit**

```bash
git add src/lib/orders.ts
git commit -m "feat: rewrite orders.ts on @neondatabase/serverless, same exported API"
```

---

### Task 8: Rewrite `src/lib/profiles.ts` on `@neondatabase/serverless`

**Files:**
- Modify: `src/lib/profiles.ts` (full rewrite of internals; exported types/signatures unchanged)

**Interfaces:**
- Produces (unchanged): `ShippingAddress`, `ProfileRow`, `getProfile(userId)`, `upsertProfile(userId, patch)`.

- [ ] **Step 1: Replace the file**

```ts
// src/lib/profiles.ts
/* Profiles table — same @neondatabase/serverless pattern as src/lib/orders.ts. */

import { neon } from "@neondatabase/serverless";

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

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return neon(url);
}

export async function getProfile(userId: string): Promise<ProfileRow | null> {
  const sql = db();
  if (!sql) return null;
  try {
    const rows = await sql`select * from public.profiles where id = ${userId} limit 1`;
    return (rows[0] as ProfileRow | undefined) ?? null;
  } catch {
    return null;
  }
}

/** Upsert on the `id` primary key (one row per auth user). */
export async function upsertProfile(
  userId: string,
  patch: { name?: string; phone?: string; shipping_address?: ShippingAddress }
): Promise<boolean> {
  const sql = db();
  if (!sql) return false;
  try {
    await sql`
      insert into public.profiles (id, name, phone, shipping_address, updated_at)
      values (
        ${userId}, ${patch.name ?? null}, ${patch.phone ?? null},
        ${patch.shipping_address ? JSON.stringify(patch.shipping_address) : null}::jsonb, now()
      )
      on conflict (id) do update set
        name = coalesce(excluded.name, public.profiles.name),
        phone = coalesce(excluded.phone, public.profiles.phone),
        shipping_address = coalesce(excluded.shipping_address, public.profiles.shipping_address),
        updated_at = now()
    `;
    return true;
  } catch {
    return false;
  }
}
```

Note: `on conflict (id) do update` with `coalesce(excluded.x, public.profiles.x)` matches the old PostgREST `Prefer: resolution=merge-duplicates` upsert's partial-update semantics — a field omitted from `patch` (mapped to `null` here) doesn't overwrite an existing value, since `coalesce` falls back to the current row's value when the incoming value is `null`. (This means a field can't be explicitly cleared to `null` via this function — matches the original's behavior, since the original also never sent `null` for an omitted key, only for keys not present in the JSON body at all, and PostgREST likewise only updates present keys.)

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors from this file.

- [ ] **Step 3: Manual verification against the live database**

```bash
source .env.local
psql "$DATABASE_URL" -c "insert into public.profiles (id, name) values (gen_random_uuid(), 'Test User') returning id;"
```
(Copy the returned id, then:)
```bash
psql "$DATABASE_URL" -c "select id, name, phone from public.profiles where name = 'Test User';"
psql "$DATABASE_URL" -c "delete from public.profiles where name = 'Test User';"
```
Confirms the table accepts inserts with the expected column shape.

- [ ] **Step 4: Commit**

```bash
git add src/lib/profiles.ts
git commit -m "feat: rewrite profiles.ts on @neondatabase/serverless, same exported API"
```

---

### Task 9: Signup page (`src/app/account/signup/SignupForm.tsx`)

Adds a required "Full name" field (Better Auth's `signUp.email` requires `name`, unlike Supabase's `signUp` which didn't collect it) and swaps the auth call.

**Files:**
- Modify: `src/app/account/signup/SignupForm.tsx`

**Interfaces:**
- Consumes: `authClient` from `@/lib/auth/client` (Task 3).

- [ ] **Step 1: Replace the file**

```tsx
// src/app/account/signup/SignupForm.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { TEXT, SUB, DATUM, LINE, BG } from "@/components/v2/theme";

export default function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: signUpError } = await authClient.signUp.email({ email, name, password });
    if (signUpError) {
      setError(signUpError.message ?? "Something went wrong. Please try again.");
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
        type="text"
        required
        autoComplete="name"
        placeholder="Full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full rounded-xl px-4 py-3.5 text-sm outline-none"
        style={input}
      />
      <input
        type="email"
        required
        autoComplete="email"
        placeholder="Email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mt-3 w-full rounded-xl px-4 py-3.5 text-sm outline-none"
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

(`SURFACE` was imported but unused in the original file — not carried over, since it's genuinely unused and this is a full rewrite, not a patch.)

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors from this file.

- [ ] **Step 3: Manual check against the live auth backend**

Run `bun run dev`, visit `http://localhost:3000/account/signup`, submit a real name/email/password. Expected: redirected to `/account/orders`. Verify the account was actually created:
```bash
source .env.local
psql "$DATABASE_URL" -c "select id, name, email from neon_auth.\"user\" order by \"createdAt\" desc limit 3;"
```
Confirm the just-created row appears.

- [ ] **Step 4: Commit**

```bash
git add src/app/account/signup/SignupForm.tsx
git commit -m "feat: signup form collects name, calls authClient.signUp.email"
```

---

### Task 10: Login page (`src/app/account/login/LoginForm.tsx`)

**Files:**
- Modify: `src/app/account/login/LoginForm.tsx`

**Interfaces:**
- Consumes: `authClient` from `@/lib/auth/client` (Task 3).

- [ ] **Step 1: Replace the file**

```tsx
// src/app/account/login/LoginForm.tsx
"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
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
    const { error: signInError } = await authClient.signIn.email({ email, password });
    if (signInError) {
      setError("Incorrect email or password.");
      setBusy(false);
      return;
    }
    router.push(next && next.startsWith("/account/") ? next : "/account/orders");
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

(The `next` redirect check is tightened to `startsWith("/account/")` — a Minor finding from the original implementation's review noted the old `startsWith("/account")` check was slightly loose; fixing it here since this is a full rewrite touching the same line anyway.)

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors from this file.

- [ ] **Step 3: Manual check against the live auth backend**

With `bun run dev` running, sign in with the account created in Task 9. Expected: redirected to `/account/orders`, and a `sb-`-style session cookie is replaced by a Better Auth session cookie — check via DevTools → Application → Cookies (name will be something Better-Auth-specific, not `sb-*`).

- [ ] **Step 4: Commit**

```bash
git add src/app/account/login/LoginForm.tsx
git commit -m "feat: login form calls authClient.signIn.email"
```

---

### Task 11: Forgot-password page (`src/app/account/forgot-password/page.tsx`)

**Files:**
- Modify: `src/app/account/forgot-password/page.tsx`

**Interfaces:**
- Consumes: `authClient` from `@/lib/auth/client` (Task 3).

- [ ] **Step 1: Replace the file**

```tsx
// src/app/account/forgot-password/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { authClient } from "@/lib/auth/client";
import { BG, TEXT, SUB, LINE, accentOnDark } from "@/components/v2/theme";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await authClient.requestPasswordReset({
      email,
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

- [ ] **Step 2: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors from this file.

- [ ] **Step 3: Manual check**

With `bun run dev` running, submit the Task 9 test account's email. Expected: success state shows regardless of outcome (unchanged UX). Full email-link round-trip verification happens in Task 12 (needs the reset-password page updated first to actually consume the token).

- [ ] **Step 4: Commit**

```bash
git add src/app/account/forgot-password/page.tsx
git commit -m "feat: forgot-password calls authClient.requestPasswordReset"
```

---

### Task 12: Reset-password page (`src/app/account/reset-password/page.tsx`, `ResetPasswordForm.tsx`)

Better Auth's `resetPassword` needs the reset token, which arrives as a `?token=` query param on the link the user clicked (per `redirectTo` set in Task 11). The page must read it and pass it to the form.

**Files:**
- Modify: `src/app/account/reset-password/page.tsx`
- Modify: `src/app/account/reset-password/ResetPasswordForm.tsx`

**Interfaces:**
- Consumes: `authClient` from `@/lib/auth/client` (Task 3).

- [ ] **Step 1: Update the page to read and pass the token**

```tsx
// src/app/account/reset-password/page.tsx
import Image from "next/image";
import { BG, TEXT } from "@/components/v2/theme";
import ResetPasswordForm from "./ResetPasswordForm";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <main
      className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-16"
      style={{ background: BG, color: TEXT }}
    >
      <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-8 w-auto" priority />
      <h1 className="mt-8 text-2xl">Choose a new password</h1>
      <ResetPasswordForm token={token} />
    </main>
  );
}
```

- [ ] **Step 2: Update the form to accept and use the token**

```tsx
// src/app/account/reset-password/ResetPasswordForm.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { TEXT, SUB, DATUM, LINE, BG } from "@/components/v2/theme";

export default function ResetPasswordForm({ token }: { token?: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError("This link is missing its reset token — request a new one from the sign-in page.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: resetError } = await authClient.resetPassword({ newPassword: password, token });
    if (resetError) {
      setError(resetError.message ?? "This link is invalid or has expired.");
      setBusy(false);
      return;
    }
    router.push("/account/login");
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

Note: after a successful `resetPassword`, Better Auth's `resetPassword` call does NOT establish a logged-in session on its own (unlike Supabase's flow, where the reset-link landing page arrives already in an active recovery session) — the user must sign in again with their new password. This is why the redirect target changes from `/account/orders` to `/account/login` (a genuine, necessary behavioral difference from the Supabase version, not an oversight).

- [ ] **Step 3: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors from either file.

- [ ] **Step 4: Manual check — full round trip**

With `bun run dev` running:
1. Go to `/account/forgot-password`, submit the Task 9 test account's email.
2. Check the Neon Auth logs/email delivery (if `RESEND_API_KEY`-equivalent isn't configured for Neon Auth's own email sending, check whether Neon Auth logs the reset link to the server console in development — note in your report which path you used).
3. Follow the link to `/account/reset-password?token=...`, set a new password.
4. Expected: redirected to `/account/login`; sign in with the NEW password succeeds; sign in with the OLD password fails.

- [ ] **Step 5: Commit**

```bash
git add src/app/account/reset-password/
git commit -m "feat: reset-password reads token from URL, calls authClient.resetPassword"
```

---

### Task 13: Profile password-change + AccountNav sign-out

`changePassword` requires the current password (unlike Supabase's `updateUser`) — add that field. `signOut` swaps to the new client.

**Correction (found during Task 12's live testing, applies here too):** none of the `authClient.*` calls added in Tasks 9–12 are wrapped in `try/catch`. Live browser testing found that when `authClient.signIn.email` fails, it can throw rather than resolve with `{error}` in at least some real-browser scenarios — with no `try/catch`, the `busy`/`pwBusy` state never resets, so the UI hangs on its loading label forever with no error shown. `changePassword` below is written WITH the required `try/catch` from the start (unlike Tasks 9–12, which are being fixed in a separate follow-up commit before this task runs) — do not remove it.

**Files:**
- Modify: `src/app/account/profile/ProfileForm.tsx`
- Modify: `src/app/account/AccountNav.tsx`

**Interfaces:**
- Consumes: `authClient` from `@/lib/auth/client` (Task 3).

- [ ] **Step 1: Update `ProfileForm.tsx`'s password-change block**

Replace the imports (drop `createBrowserSupabase`, add `authClient`):

```tsx
import { authClient } from "@/lib/auth/client";
```

Add a `currentPassword` state alongside `newPassword`:

```tsx
  const [currentPassword, setCurrentPassword] = useState("");
```

Replace the `changePassword` function:

```tsx
  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    setPwMsg(null);
    try {
      const { error } = await authClient.changePassword({ newPassword, currentPassword });
      setPwBusy(false);
      setPwMsg(error ? (error.message ?? "Could not update password.") : "Password updated.");
      if (!error) {
        setNewPassword("");
        setCurrentPassword("");
      }
    } catch {
      setPwBusy(false);
      setPwMsg("Could not update password. Please try again.");
    }
  };
```

Add a "Current password" input before the "New password" input in the password-change `<form>` (same styling as the existing input):

```tsx
        <input
          type="password"
          placeholder="Current password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="mt-3 w-full max-w-xs rounded-lg px-4 py-3 text-sm outline-none"
          style={input}
        />
```

Update the submit button's `disabled` condition to also require `currentPassword`:

```tsx
          <button type="submit" disabled={pwBusy || newPassword.length < 8 || currentPassword.length === 0} className="rounded-full px-6 py-2.5 text-[0.68rem] uppercase tracking-[0.18em] disabled:opacity-50" style={{ border: `1px solid ${LINE}`, color: TEXT }}>
```

- [ ] **Step 2: Update `AccountNav.tsx`**

Replace the import:

```tsx
import { authClient } from "@/lib/auth/client";
```

Replace the `signOut` function body:

```tsx
  const signOut = async () => {
    try {
      await authClient.signOut();
    } catch {
      // best-effort — still navigate home even if the sign-out call itself fails
    }
    router.push("/");
    router.refresh();
  };
```

- [ ] **Step 3: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors from either file.

- [ ] **Step 4: Manual check**

With `bun run dev` running, signed in as the Task 9 test account: visit `/account/profile`, attempt a password change with the WRONG current password (expect an error message, password NOT changed — verify by then trying to log in with the attempted new password and confirming it fails), then with the CORRECT current password (expect success, then confirm login with the new password works). Click "Sign out" — confirm redirected to `/` and `/account/orders` now redirects to login again.

- [ ] **Step 5: Commit**

```bash
git add src/app/account/profile/ProfileForm.tsx src/app/account/AccountNav.tsx
git commit -m "feat: profile password-change requires current password; sign-out uses Neon Auth"
```

---

### Task 14: Server-side session reads — account pages

Swaps every remaining `createServerSupabase().auth.getUser()` call to `auth.getSession()`.

**Files:**
- Modify: `src/app/account/profile/page.tsx`
- Modify: `src/app/account/orders/page.tsx`
- Modify: `src/app/account/orders/[id]/page.tsx`

**Interfaces:**
- Consumes: `auth` from `@/lib/auth/server` (Task 2).

- [ ] **Step 1: `src/app/account/profile/page.tsx`**

Replace the import:

```tsx
import { auth } from "@/lib/auth/server";
```

Replace the session-read block:

```tsx
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user) redirect("/account/login");
```

Leave everything else in the file unchanged (`getProfile(user.id)`, the `root` style object, `<AccountNav>`, `<ProfileForm>` — `user.email` and `user.id` both exist on Better Auth's session user, same as before).

- [ ] **Step 2: `src/app/account/orders/page.tsx`**

Same replacement pattern:

```tsx
import { auth } from "@/lib/auth/server";
```

```tsx
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user) redirect("/account/login");

  const orders = await listOrdersForCustomer(user.id);
```

- [ ] **Step 3: `src/app/account/orders/[id]/page.tsx`**

Same replacement pattern:

```tsx
import { auth } from "@/lib/auth/server";
```

```tsx
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user) redirect("/account/login");

  const order = await getOrderById(id);
  // Ownership check — never trust the URL alone. A missing order and someone
  // else's order both 404, so an attacker can't distinguish "doesn't exist"
  // from "exists but isn't yours."
  if (!order || order.customer_id !== user.id) notFound();
```

This preserves the exact ownership-check property from the original implementation (verified airtight in its own review) — only the session source changed, the comparison logic (`order.customer_id !== user.id` → `notFound()`) is untouched.

- [ ] **Step 4: Typecheck**

Run: `bunx tsc --noEmit`
Expected: no errors from any of the three files.

- [ ] **Step 5: Build**

Run: `bun run build`
Expected: succeeds.

- [ ] **Step 6: Manual check**

Signed in as the Task 9 test account (after Task 13's password change, sign in again with the new password): visit `/account/profile` and `/account/orders` — both load without redirecting to login. If any test order exists from Task 7's manual SQL insert, note whether it appears (it was deleted in Task 7 Step 3, so the list should legitimately be empty — that's expected, not a bug).

- [ ] **Step 7: Commit**

```bash
git add src/app/account/profile/page.tsx src/app/account/orders/page.tsx src/app/account/orders/\[id\]/page.tsx
git commit -m "feat: account pages read session via auth.getSession()"
```

---

### Task 15: Server-side session reads — API routes

**Files:**
- Modify: `src/app/api/account/profile/route.ts`
- Modify: `src/app/api/account/link-guest-orders/route.ts`

**Interfaces:**
- Consumes: `auth` from `@/lib/auth/server` (Task 2).

- [ ] **Step 1: `src/app/api/account/profile/route.ts`**

Replace the import:

```ts
import { auth } from "@/lib/auth/server";
```

Replace the session-read block:

```ts
export async function PATCH(req: Request) {
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
```

Leave the rest of the function body unchanged.

- [ ] **Step 2: `src/app/api/account/link-guest-orders/route.ts`**

Replace the import:

```ts
import { auth } from "@/lib/auth/server";
```

Replace the body:

```ts
export async function POST() {
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user?.email) return NextResponse.json({ ok: true });

  await linkGuestOrdersToCustomer(user.email, user.id);
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 3: Typecheck**

Run: `bunx tsc --noEmit`
Expected: **zero errors anywhere in the project** — this is the last file touching a `@/lib/supabase/*` import, so the full error list from Task 6 should now be empty.

- [ ] **Step 4: Build**

Run: `bun run build`
Expected: succeeds.

- [ ] **Step 5: Manual check**

Signed in as the Task 9 test account, visit `/account/profile`, save a name/phone/address change, reload — confirm it persisted (via the page re-rendering with the saved values, and/or a direct `psql` check on `public.profiles`).

- [ ] **Step 6: Commit**

```bash
git add src/app/api/account/profile/route.ts src/app/api/account/link-guest-orders/route.ts
git commit -m "feat: account API routes read session via auth.getSession()"
```

---

### Task 16: Full-branch live verification

No individual file changes — this task is entirely verification, now that (unlike the original Supabase implementation) a real backend exists to test against end-to-end.

- [ ] **Step 1: Full clean build**

```bash
rm -rf .next
bunx tsc --noEmit
bun run build
```
Expected: both clean.

- [ ] **Step 2: Grep for any leftover Supabase reference**

```bash
grep -rn "supabase\|Supabase\|SUPABASE" src/ --include="*.ts" --include="*.tsx" | grep -v "NEXT_PUBLIC_SUPABASE" | grep -v "src/lib/pricing.ts"
```
Expected: no output. (`NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY` in `src/lib/pricing.ts` are the UNRELATED legacy pricing-only Supabase project — those stay, per the original design's explicit "never touch the legacy project" rule. Any OTHER match means a leftover reference this plan missed — fix it before proceeding.)

- [ ] **Step 3: Live end-to-end smoke test**

With `bun run dev` running, walk through the full flow fresh (a new test account, not reusing Task 9's):
1. Sign up at `/account/signup` with a new name/email/password.
2. Confirm redirected to `/account/orders` (empty state).
3. Visit `/account/profile`, save details, confirm persistence on reload.
4. Sign out via `AccountNav`, confirm `/account/orders` redirects to login.
5. Sign back in at `/account/login`.
6. Use `/account/forgot-password` → reset flow end to end (as in Task 12, but as a fresh confirmation now that everything is wired together).
7. Directly verify guest→account linking: insert a fake guest order via `psql` for a NEW email you haven't signed up with yet (`insert into public.orders (id, guest_email, amount_total_cents) values ('test_link_16', 'newlinktest@example.com', 5000);`), then sign up a NEW account using that exact email, and confirm `/account/orders` shows that order (proves `linkGuestOrdersToCustomer`, called from Task 9's `/api/account/link-guest-orders` fetch, actually works end-to-end against the real database). Clean up afterward: `psql "$DATABASE_URL" -c "delete from public.orders where id = 'test_link_16';"`.
8. Confirm `/admin` still loads and requires its separate password (unaffected by this entire migration — it only ever calls `src/lib/orders.ts`'s exported functions, never Supabase or Neon Auth directly).

- [ ] **Step 4: Clean up test data**

```bash
source .env.local
psql "$DATABASE_URL" -c "delete from public.orders where id like 'test_%';"
psql "$DATABASE_URL" -c "delete from neon_auth.\"user\" where email in ('<task-9-test-email>', '<task-16-fresh-test-email>', 'newlinktest@example.com');"
```
(Substitute the actual emails used during testing.)

- [ ] **Step 5: Report**

No commit for this task (verification only). Write a summary of what was tested and confirmed working, for the task reviewer and the final whole-branch review.

---

## Self-Review Notes

- **Spec coverage:** every file-by-file replacement item from `2026-07-20-neon-migration-design.md`'s table is covered: `orders.ts`/`profiles.ts` (Tasks 7–8, exact signatures preserved), `src/lib/supabase/*` → `src/lib/auth/*` (Tasks 2, 3, 6), `middleware.ts` (Task 4), every `/account/*` form (Tasks 9–13), both `/api/account/*` routes (Task 15 — `profile` and `link-guest-orders`), `.env.example`/schema (Task 1). The new `/api/auth/[...path]` route (not in the original Supabase file list, since it didn't exist under that architecture) is Task 5.
- **Preserved correctness properties, explicitly re-verified per task:** insert-only idempotency (Task 7, both in the rewritten code and its Step 3 manual check reasoning); exact-match email linking (Task 7's rewrite + doc comment, Task 16 Step 3's live end-to-end proof); the ownership 404-on-any-mismatch property on `/account/orders/[id]` (Task 14 Step 3, explicitly calls out that only the session source changed).
- **No placeholders:** every code block is complete, copy-pasteable. The one explicitly-deferred-to-implementation item from the design doc (Better Auth's exact client method names) was resolved BEFORE writing this plan by installing the real package and reading its type definitions — Global Constraints documents the confirmed names, and no task says "TBD" or "confirm this later."
- **Type consistency:** `auth` (Task 2) is the exact name imported in Tasks 4, 5, 14, 15. `authClient` (Task 3) is the exact name imported in Tasks 9–13. `OrderRow`/`OrderStatus`/`OrderItemSnapshot` (Task 7) and `ProfileRow`/`ShippingAddress` (Task 8) are unchanged from the pre-migration code, so no downstream file needs updated type imports.
- **New real behavioral differences from Supabase, called out rather than silently absorbed:** `signUp.email` requires `name` (Task 9 adds the field); `changePassword` requires `currentPassword` (Task 13 adds the field + validation); `resetPassword` doesn't establish a session (Task 12's redirect target changes from `/account/orders` to `/account/login`, with an explanatory comment).
