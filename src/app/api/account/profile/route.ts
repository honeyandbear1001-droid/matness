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
