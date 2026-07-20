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
