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
