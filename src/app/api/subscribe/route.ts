import { NextResponse } from "next/server";
import { EMAIL_RE } from "@/lib/promo";

export const runtime = "nodejs";

/**
 * Welcome-gift email capture → Resend Audience.
 * Safe no-op when RESEND_API_KEY / RESEND_AUDIENCE_ID are unset: logs and
 * returns ok so the popup reveal is never blocked. A malformed email is the
 * only case that 400s.
 */
export async function POST(req: Request) {
  let email = "";
  try {
    const body = (await req.json()) as { email?: unknown };
    email = typeof body.email === "string" ? body.email.trim() : "";
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }

  const key = process.env.RESEND_API_KEY;
  const audienceId = process.env.RESEND_AUDIENCE_ID;
  if (!key || !audienceId) {
    console.log("[subscribe] Resend not configured — skipped:", email);
    return NextResponse.json({ ok: true, skipped: true });
  }

  try {
    const res = await fetch(
      `https://api.resend.com/audiences/${audienceId}/contacts`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, unsubscribed: false }),
      }
    );
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      // "already exists" (409/422) is a success from our POV — the lead is captured.
      if (res.status === 409 || res.status === 422) {
        return NextResponse.json({ ok: true });
      }
      console.error("[subscribe] Resend add-contact failed", res.status, detail);
      // Best-effort: never fail the popup over an infra hiccup.
      return NextResponse.json({ ok: true, skipped: true });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[subscribe] network error", e);
    return NextResponse.json({ ok: true, skipped: true });
  }
}
