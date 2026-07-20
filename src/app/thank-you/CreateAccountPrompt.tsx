"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { BG, TEXT, SUB, DATUM, LINE, BRASS } from "@/components/v2/theme";

/* Shown on /thank-you when the buyer checked out as a guest and has no
 * account yet (checked server-side in page.tsx). Creates a real account
 * with the same email as this order, then /api/account/link-guest-orders
 * attaches this (and any other past guest order) to it automatically. */
export default function CreateAccountPrompt({ email, name: initialName }: { email: string; name?: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { error: signUpError } = await authClient.signUp.email({ email, name, password });
      if (signUpError) {
        setError(signUpError.message ?? "Something went wrong. Please try again.");
        setBusy(false);
        return;
      }
      // Best-effort: attach this (and any other past guest) order to the new account.
      fetch("/api/account/link-guest-orders", { method: "POST" }).catch(() => {});
      setDone(true);
      setBusy(false);
    } catch {
      setError("Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  const input = { background: BG, border: `1px solid ${LINE}`, color: TEXT } as React.CSSProperties;

  if (done) {
    return (
      <div className="mx-auto mt-8 w-full max-w-md rounded-2xl p-5 text-center" style={{ border: `1px solid ${LINE}` }}>
        <p className="text-sm" style={{ color: BRASS }}>Account created — this order is now saved to your account.</p>
        <button
          type="button"
          onClick={() => router.push("/account/orders")}
          className="mt-3 rounded-full px-6 py-2.5 text-[0.68rem] uppercase tracking-[0.18em]"
          style={{ background: TEXT, color: BG }}
        >
          View my orders
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-8 w-full max-w-md rounded-2xl p-5 text-left" style={{ border: `1px solid ${LINE}` }} noValidate>
      <p className="text-sm" style={{ color: TEXT }}>Want to track this order? Create a password to set up your account.</p>
      <p className="mt-1 text-xs" style={{ color: SUB }}>{email}</p>
      <input
        type="text"
        required
        autoComplete="name"
        placeholder="Full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="mt-3 w-full rounded-lg px-4 py-3 text-sm outline-none"
        style={input}
      />
      <input
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        placeholder="Password (min. 8 characters)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="mt-3 w-full rounded-lg px-4 py-3 text-sm outline-none"
        style={input}
      />
      {error && <p className="mt-2 text-xs" style={{ color: DATUM }}>{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="mt-3 w-full rounded-full py-3 text-[0.7rem] uppercase tracking-[0.18em] disabled:opacity-50"
        style={{ background: TEXT, color: BG }}
      >
        {busy ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
