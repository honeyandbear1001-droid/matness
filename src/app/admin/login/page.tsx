import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Image from "next/image";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { ADMIN_COOKIE, verifySessionValue } from "@/lib/adminAuth";
import { BG, SURFACE, TEXT, SUB, DATUM, LINE, accentOnDark } from "@/components/v2/theme";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Dashboard Login — MATNESS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const jar = await cookies();
  if (verifySessionValue(jar.get(ADMIN_COOKIE)?.value)) redirect("/admin");
  const { error } = await searchParams;
  const configured = !!process.env.ADMIN_PASSWORD;

  return (
    <main
      className="flex min-h-[100svh] flex-col items-center justify-center px-5"
      style={{ background: BG, color: TEXT, fontFamily: body.style.fontFamily }}
    >
      <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-8 w-auto" priority />
      <h1 className="mt-8" style={{ fontFamily: display.style.fontFamily, fontSize: "1.8rem" }}>
        Order Dashboard
      </h1>
      <p className="mt-2 text-sm" style={{ color: SUB }}>
        Orders &amp; fulfilment
      </p>

      {!configured ? (
        <p className="mt-8 max-w-sm text-center text-sm leading-relaxed" style={{ color: DATUM }}>
          ADMIN_PASSWORD is not set. Add it to the environment (Vercel → Settings → Environment
          Variables) to enable the admin.
        </p>
      ) : (
        <form method="POST" action="/api/admin/login" className="mt-8 w-full max-w-xs">
          <input
            type="password"
            name="password"
            required
            autoFocus
            placeholder="Password"
            autoComplete="current-password"
            className="w-full rounded-xl px-4 py-3.5 text-sm outline-none"
            style={{ background: SURFACE, border: `1px solid ${error ? DATUM : LINE}`, color: TEXT }}
          />
          {error && (
            <p className="mt-2 text-xs" style={{ color: DATUM }}>
              Wrong password — try again.
            </p>
          )}
          <button
            type="submit"
            className="mt-4 w-full rounded-full py-3.5 text-[0.72rem] uppercase tracking-[0.2em]"
            style={{ background: TEXT, color: BG }}
          >
            Enter
          </button>
        </form>
      )}

      <p className="mt-10 text-xs" style={{ color: SUB }}>
        <a href="/" style={{ color: accentOnDark }}>← matness.co</a>
      </p>
    </main>
  );
}
