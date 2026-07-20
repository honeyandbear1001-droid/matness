"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { TEXT, DATUM, LINE, BG } from "@/components/v2/theme";

export default function LoginForm({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ next?: string }>;
}) {
  const { next } = use(searchParamsPromise);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { error: signInError } = await authClient.signIn.email({ email, password });
      if (signInError) {
        setError("Incorrect email or password.");
        setBusy(false);
        return;
      }
      router.push(next && next.startsWith("/account/") ? next : "/account/orders");
      router.refresh();
    } catch {
      setError("Incorrect email or password.");
      setBusy(false);
    }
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
        autoComplete="current-password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="mt-3 w-full rounded-xl px-4 py-3.5 text-sm outline-none"
        style={input}
      />
      {error && <p className="mt-2 text-xs" style={{ color: DATUM }}>{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="mt-4 w-full rounded-full py-3.5 text-[0.72rem] uppercase tracking-[0.2em] disabled:opacity-50"
        style={{ background: TEXT, color: BG }}
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
