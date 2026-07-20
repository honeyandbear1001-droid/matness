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
  // Customer accounts run on a separate, dedicated Supabase project — until
  // its credentials are added, redirect /account/* home instead of crashing
  // (createServerClient throws synchronously on an empty URL/key). Same
  // "safe no-op until configured" convention as Stripe/Resend elsewhere.
  if (
    !process.env.NEXT_PUBLIC_ACCOUNTS_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_ACCOUNTS_SUPABASE_ANON_KEY
  ) {
    return NextResponse.redirect(new URL("/", req.url));
  }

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
