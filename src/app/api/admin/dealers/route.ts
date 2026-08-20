import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, verifySessionValue } from "@/lib/adminAuth";
import {
  createDealer,
  setDealerStatus,
  setDealerTier,
  type DealerStatus,
  type DealerTier,
} from "@/lib/dealers";

export const runtime = "nodejs";

const TIERS: DealerTier[] = ["authorized", "silver", "gold", "elite"];
const STATUSES: DealerStatus[] = ["pending", "active", "suspended"];

/* Dealer administration. Gated on the same /admin cookie the orders dashboard
 * uses — dealer tiers set commercial pricing, so this must never be reachable
 * by a signed-in customer, only by whoever holds ADMIN_PASSWORD.
 *
 * Plain-form + 303 redirect, matching /api/admin/ship: /admin/dealers stays a
 * server component with no client-side state to get out of sync. */
export async function POST(req: Request) {
  const jar = await cookies();
  if (!verifySessionValue(jar.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.redirect(new URL("/admin/login", req.url), 303);
  }

  const form = await req.formData().catch(() => null);
  const action = String(form?.get("action") ?? "");
  const back = (params: Record<string, string>) => {
    const url = new URL("/admin/dealers", req.url);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    return NextResponse.redirect(url, 303);
  };

  if (action === "create") {
    const result = await createDealer({
      email: String(form?.get("email") ?? "").slice(0, 200),
      businessName: String(form?.get("business_name") ?? "").slice(0, 200),
      contactName: String(form?.get("contact_name") ?? "").slice(0, 120),
      contactPhone: String(form?.get("contact_phone") ?? "").slice(0, 40),
      notes: String(form?.get("notes") ?? "").slice(0, 1000),
    });
    return result.ok
      ? back({ created: "1" })
      : back({ error: result.error });
  }

  if (action === "set_tier") {
    const id = String(form?.get("id") ?? "");
    const tier = String(form?.get("tier") ?? "") as DealerTier;
    if (!id || !TIERS.includes(tier)) return back({ error: "Unknown tier." });
    const ok = await setDealerTier(id, tier);
    return ok ? back({ updated: "1" }) : back({ error: "Could not update the tier." });
  }

  if (action === "set_status") {
    const id = String(form?.get("id") ?? "");
    const status = String(form?.get("status") ?? "") as DealerStatus;
    if (!id || !STATUSES.includes(status)) return back({ error: "Unknown status." });
    const ok = await setDealerStatus(id, status);
    return ok ? back({ updated: "1" }) : back({ error: "Could not update the status." });
  }

  return back({ error: "Unknown action." });
}
