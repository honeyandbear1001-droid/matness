"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { authClient } from "@/lib/auth/client";
import { BG, TEXT, SUB, LINE, accentOnDark } from "@/components/v2/theme";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/account/reset-password`,
      });
    } catch {
      // Swallow — the success state below is shown unconditionally.
    } finally {
      // Always show the same success state, whether or not the email exists,
      // and whether the call threw, resolved with an error, or succeeded —
      // never reveal account existence via this form.
      setSent(true);
      setBusy(false);
    }
  };

  return (
    <main
      className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-16 text-center"
      style={{ background: BG, color: TEXT }}
    >
      <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-8 w-auto" priority />
      <h1 className="mt-8 text-2xl">Reset your password</h1>
      {sent ? (
        <p className="mt-4 max-w-xs text-sm" style={{ color: SUB }}>
          If an account exists for {email}, a reset link is on its way.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-8 w-full max-w-xs" noValidate>
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl px-4 py-3.5 text-sm outline-none"
            style={{ background: BG, border: `1px solid ${LINE}`, color: TEXT }}
          />
          <button
            type="submit"
            disabled={busy}
            className="mt-4 w-full rounded-full py-3.5 text-[0.72rem] uppercase tracking-[0.2em] disabled:opacity-50"
            style={{ background: TEXT, color: BG }}
          >
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
      <p className="mt-10 text-xs" style={{ color: SUB }}>
        <Link href="/account/login" style={{ color: accentOnDark }}>← Back to sign in</Link>
      </p>
    </main>
  );
}
