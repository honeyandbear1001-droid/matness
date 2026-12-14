import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, verifySessionValue } from "@/lib/adminAuth";
import { listCompletedSessions } from "@/lib/stripe";
import { finaliseOrder } from "@/lib/fulfil";

export const runtime = "nodejs";
export const maxDuration = 60;

/* Admin-only recovery: look at Stripe's paid Checkout sessions from the last
 * N days (default 30, max 90) and run each through finaliseOrder. Orders with
 * no row get recorded; any customer confirmation or shop alert not yet sent
 * (per the Stripe PaymentIntent markers) gets sent once. Already-handled
 * orders are untouched, so pressing it twice is safe. */
export async function POST(req: Request) {
  const jar = await cookies();
  if (!verifySessionValue(jar.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.redirect(new URL("/admin/login", req.url), 303);
  }
  const back = (q: string) => NextResponse.redirect(new URL(`/admin?${q}`, req.url), 303);
  if (!process.env.STRIPE_SECRET_KEY) return back("error=stripe-not-configured");

  const form = await req.formData().catch(() => null);
  const daysRaw = Number(form?.get("days") ?? 30);
  const days = Number.isFinite(daysRaw) ? Math.min(90, Math.max(1, Math.floor(daysRaw))) : 30;
  const since = Date.now() / 1000 - days * 86400;

  const paid = (await listCompletedSessions(100, since)).filter(
    (s) => s.payment_status === "paid" || s.payment_status === "no_payment_required"
  );
  console.log(`[order] admin-sync: ${paid.length} paid session(s) in the last ${days} day(s)`);

  let recorded = 0;
  let emailed = 0;
  let failed = 0;
  for (const s of paid) {
    const r = await finaliseOrder(s.id, "admin-sync");
    if (r.recorded === "yes") recorded++;
    if (r.customerEmail === "sent" || r.storeEmail === "sent") emailed++;
    if (r.transient || r.recorded === "failed" || r.customerEmail === "failed" || r.storeEmail === "failed") failed++;
  }
  return back(`synced=${paid.length}&emailed=${emailed}&failed=${failed}&recorded=${recorded}`);
}
