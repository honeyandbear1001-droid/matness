import { NextResponse } from "next/server";
import { ADMIN_COOKIE, checkPassword, makeSessionValue, sessionCookieOptions } from "@/lib/adminAuth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const password = String(form?.get("password") ?? "");

  if (!checkPassword(password)) {
    // Slow the response a touch — makes online brute-force impractical.
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.redirect(new URL("/admin/login?error=1", req.url), 303);
  }

  const res = NextResponse.redirect(new URL("/admin", req.url), 303);
  res.cookies.set(ADMIN_COOKIE, makeSessionValue(), sessionCookieOptions);
  return res;
}
