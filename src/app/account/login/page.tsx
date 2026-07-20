import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { BG, TEXT, SUB, accentOnDark } from "@/components/v2/theme";
import LoginForm from "./LoginForm";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Sign In — MATNESS",
  robots: { index: false, follow: false },
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <main
      className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-16"
      style={{ background: BG, color: TEXT, fontFamily: body.style.fontFamily }}
    >
      <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-8 w-auto" priority />
      <h1 className="mt-8" style={{ fontFamily: display.style.fontFamily, fontSize: "1.8rem" }}>
        Sign in
      </h1>
      <p className="mt-2 text-sm" style={{ color: SUB }}>Access your orders and account.</p>

      <LoginForm searchParamsPromise={searchParams} />

      <p className="mt-4 text-xs" style={{ color: SUB }}>
        <Link href="/account/forgot-password" style={{ color: accentOnDark }}>Forgot password?</Link>
      </p>
      <p className="mt-3 text-xs" style={{ color: SUB }}>
        New here? <Link href="/account/signup" style={{ color: accentOnDark }}>Create an account</Link>
      </p>
      <p className="mt-10 text-xs" style={{ color: SUB }}>
        <Link href="/" style={{ color: accentOnDark }}>← matness.co</Link>
      </p>
    </main>
  );
}
