# Migrate Customer Accounts + Orders from Supabase to Neon — Design

**Date:** 2026-07-20
**Branch:** new branch off `main`, created at implementation time
**Status:** Approved design, ready for implementation plan

## Summary

The customer-accounts-orders feature (built, reviewed, merged to `main`, and
deployed) currently targets a Supabase project that was never actually
created — no credentials exist anywhere, and `/account/*` safely redirects
home via a guard added just before deploy. Rather than create that Supabase
project, this migrates the whole feature onto **Neon Postgres**, provisioned
through the Vercel Marketplace, using Neon's **Managed Better Auth** for
email+password authentication.

The Neon project is already provisioned (`neon-carmine-castle`, connected to
the `matness` Vercel project, env vars present in all three environments —
confirmed via `vercel env ls`). Neon Auth is enabled by default and its
`neon_auth` schema already exists in the live database — inspected directly
via `psql` rather than guessed from documentation:

```
neon_auth.user     — id uuid PK (gen_random_uuid()), name, email (unique),
                      emailVerified, image, role, banned, banReason,
                      banExpires, createdAt, updatedAt
neon_auth.session  — id uuid PK, token (unique), userId uuid FK -> user(id),
                      expiresAt, ipAddress, userAgent, ...
neon_auth.account  — id uuid PK, userId uuid FK -> user(id), providerId,
                      accountId, password, accessToken/refreshToken/...
neon_auth.verification, .jwks, .organization, .member, .invitation,
neon_auth.project_config  — present, unused by this feature
```

## Scope decisions (locked, from brainstorming)

| Decision | Choice |
|---|---|
| Auth provider | Neon Managed Better Auth (email+password), replacing Supabase Auth |
| Auth UI | Keep the existing custom-styled forms — Better Auth's client is headless (`signIn.email()`, `signUp.email()`, `changePassword()`, etc.), same shape as what's being replaced. No UI rewrite, no adoption of `@neondatabase/auth-ui`'s prebuilt components. |
| `orders.ts`/`profiles.ts` | Keep their exact current exported function signatures. Only internals change (PostgREST-over-`fetch` → parameterized SQL over `@neondatabase/serverless`). `/admin`, the webhook, and every customer/order page call only these functions today — none of them touch Supabase or Neon directly, so none of them need to change. |
| New dependencies | `@neondatabase/auth` (client + server helpers) + `@neondatabase/serverless` (driver), replacing `@supabase/supabase-js` + `@supabase/ssr` one-for-one. Same "one exception to the zero-dependency rule" precedent as the original Supabase plan — not a growing footprint. |
| `orders.customer_id` / `profiles.id` FK target | `uuid references neon_auth."user"(id)` — confirmed live against the actual provisioned schema, not assumed. Direct swap from the old `references auth.users(id)`. |
| Middleware | Replaced with Better Auth's built-in `auth.middleware({ loginUrl })` helper — simpler than the hand-rolled `@supabase/ssr` cookie-forwarding version it replaces. |
| Migration data | None — no live users or orders exist against the never-created Supabase project. This is a pure code swap, not a data migration. |
| Sequencing | Provisioning (already done) → inspect real schema (already done, this doc reflects it) → implement against confirmed shapes. No more guessing required. |

## File-by-file replacement plan

- **`src/lib/orders.ts`, `src/lib/profiles.ts`** — internals rewritten to use `@neondatabase/serverless`'s tagged-template SQL (`` sql`...` ``) instead of `fetch` + PostgREST query-string filters. Exported function names, parameter types, and return types stay identical: `ordersConfigured`, `findAuthUserIdByEmail`, `upsertOrderFromSession`, `listOrdersForAdmin`, `getOrderById`, `listOrdersForCustomer`, `markShipped`, `markConfirmationEmailSent`, `linkGuestOrdersToCustomer`, `getProfile`, `upsertProfile`. The insert-only idempotency in `upsertOrderFromSession` (existence check before insert, so a webhook retry never clobbers fulfilment fields) and the exact-match (not wildcard) email linking in `linkGuestOrdersToCustomer` are **preserved properties** — both were real bugs found and fixed in the original Supabase implementation's review, and must not regress in the rewrite.
- **`src/lib/supabase/client.ts`, `server.ts`** — deleted. Replaced by `src/lib/auth/client.ts` (wraps `createAuthClient()` from `@neondatabase/auth/next`) and `src/lib/auth/server.ts` (wraps `createNeonAuth()` from `@neondatabase/auth/next/server`).
- **`src/middleware.ts`** — replaced with the Better Auth middleware helper, protecting the same `/account/*` paths with the same public-path exceptions (login/signup/forgot-password/reset-password). The "unconfigured → redirect home" guard added just before the last deploy is removed — the database is already provisioned in every environment, so that failure mode no longer applies.
- **Every `/account/*` page's client form** (`SignupForm`, `LoginForm`, `ResetPasswordForm`, forgot-password page, `ProfileForm`'s password-change block) — same structure and styling, only the underlying auth call swaps:
  - `supabase.auth.signUp({email,password})` → `signUp.email({email,password,name})`
  - `supabase.auth.signInWithPassword({email,password})` → `signIn.email({email,password})`
  - `supabase.auth.updateUser({password})` → `changePassword({...})`
  - `supabase.auth.resetPasswordForEmail(email,{redirectTo})` → Better Auth's equivalent — **exact method name confirmed against the installed SDK's TypeScript types in the first implementation task**, not guessed from docs (the research explicitly could not confirm this method name).
- **`src/app/api/account/profile/route.ts`, `link-guest-orders/route.ts`** — same structure, resolve the current user via Better Auth's server-side session helper instead of `createServerSupabase().auth.getUser()`.
- **`.env.example`** — remove the `NEXT_PUBLIC_ACCOUNTS_SUPABASE_*`/`ACCOUNTS_SUPABASE_SERVICE_ROLE_KEY` block; document the Neon-provided vars instead (`DATABASE_URL`, `NEON_AUTH_BASE_URL`, etc. — already present in Vercel for Production/Preview/Development, confirmed via `vercel env ls`; only local `.env.local` needs `vercel env pull` once).
- **`supabase/schema.sql`** — replaced by `neon/schema.sql` (or similar), containing only the `orders`/`profiles` tables (Better Auth manages its own `neon_auth.*` tables — nothing to author for those).

## Out of scope (YAGNI)

- `@neondatabase/auth-ui`'s prebuilt components — not adopted, per the locked scope decision above.
- Social/OAuth login, magic links, SMS OTP — email+password only, matching the original feature's scope.
- Any data migration — there is no data to migrate.
- Neon's other platform services (Object Storage, Functions, AI Gateway) — irrelevant to this feature.

## Testing

- Same verification method as the original feature: no test framework in this repo, `bunx tsc --noEmit` + `bun run build` + manual/code-review checks per task, PLUS this time **live verification is actually possible** (the database exists) — direct `psql` inspection and real signup/login round-trips against the live Neon project, unlike the original Supabase implementation which had to defer all live checks.
- Regression checks to explicitly re-verify after the rewrite: insert-only idempotency (`upsertOrderFromSession`), exact-match email linking (`linkGuestOrdersToCustomer`), the ownership check on `/account/orders/[id]` (`order.customer_id !== user.id → notFound()`), and the reorder per-unit price recovery in `ReorderButton.tsx` (unaffected by this migration, but worth a smoke check since it touches order data).
