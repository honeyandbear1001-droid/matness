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
