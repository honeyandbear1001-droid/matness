import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { BG, TEXT, SUB, accentOnDark } from "@/components/v2/theme";
import SignupForm from "./SignupForm";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Create Account — MATNESS",
  robots: { index: false, follow: false },
};

export default function SignupPage() {
  return (
    <main
      className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-16"
      style={{ background: BG, color: TEXT, fontFamily: body.style.fontFamily }}
    >
      <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-8 w-auto" priority />
      <h1 className="mt-8" style={{ fontFamily: display.style.fontFamily, fontSize: "1.8rem" }}>
        Create your account
      </h1>
      <p className="mt-2 text-sm" style={{ color: SUB }}>
        Track orders, reorder in one click, save your details.
      </p>

      <SignupForm />

      <p className="mt-6 text-xs" style={{ color: SUB }}>
        Already have an account?{" "}
        <Link href="/account/login" style={{ color: accentOnDark }}>Sign in</Link>
      </p>
      <p className="mt-10 text-xs" style={{ color: SUB }}>
        <Link href="/" style={{ color: accentOnDark }}>← matness.co</Link>
      </p>
    </main>
  );
}
