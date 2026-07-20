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
