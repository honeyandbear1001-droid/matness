/* /admin auth — single shared password (ADMIN_PASSWORD env), HMAC-signed
 * session cookie, no database. Rotating the password invalidates every
 * existing session because the signing key is derived from it. */

import crypto from "crypto";

export const ADMIN_COOKIE = "matness_admin";
const SESSION_DAYS = 30;

function signingKey(): Buffer {
  return crypto
    .createHash("sha256")
    .update(`matness-admin-v1:${process.env.ADMIN_PASSWORD || ""}`)
    .digest();
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", signingKey()).update(payload).digest("hex");
}

/** Constant-time password check. False when ADMIN_PASSWORD isn't configured. */
export function checkPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !input) return false;
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

/** Cookie value: `<expiryMs>.<hmac>` */
export function makeSessionValue(): string {
  const exp = String(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  return `${exp}.${sign(exp)}`;
}

export function verifySessionValue(value?: string | null): boolean {
  if (!process.env.ADMIN_PASSWORD || !value) return false;
  const dot = value.indexOf(".");
  if (dot < 1) return false;
  const exp = value.slice(0, dot);
  const sig = value.slice(dot + 1);
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expected = sign(exp);
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
  } catch {
    return false;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_DAYS * 24 * 60 * 60,
};
