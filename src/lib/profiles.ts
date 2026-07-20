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
