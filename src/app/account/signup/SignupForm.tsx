"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { SURFACE, TEXT, SUB, DATUM, LINE, BG } from "@/components/v2/theme";

export default function SignupForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const { error: signUpError } = await supabase.auth.signUp({ email, password });
    if (signUpError) {
      setError(signUpError.message);
      setBusy(false);
      return;
    }
    // Best-effort: attach any past guest order placed with this email.
    fetch("/api/account/link-guest-orders", { method: "POST" }).catch(() => {});
    router.push("/account/orders");
    router.refresh();
  };

  const input = { background: BG, border: `1px solid ${LINE}`, color: TEXT } as React.CSSProperties;

  return (
    <form onSubmit={submit} className="mt-8 w-full max-w-xs" noValidate>
      <input
        type="email"
        required
        autoComplete="email"
        placeholder="Email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full rounded-xl px-4 py-3.5 text-sm outline-none"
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
        className="mt-3 w-full rounded-xl px-4 py-3.5 text-sm outline-none"
        style={input}
      />
      {error && (
        <p className="mt-2 text-xs" style={{ color: DATUM }}>{error}</p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="mt-4 w-full rounded-full py-3.5 text-[0.72rem] uppercase tracking-[0.2em] disabled:opacity-50"
        style={{ background: TEXT, color: BG }}
      >
        {busy ? "Creating account…" : "Create account"}
      </button>
      <p className="mt-3 text-center text-[0.66rem] leading-relaxed" style={{ color: SUB }}>
        By creating an account you agree to be contacted about your orders.
      </p>
    </form>
  );
}
