"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { TEXT, SUB, DATUM, LINE, BG } from "@/components/v2/theme";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError(updateError.message);
      setBusy(false);
      return;
    }
    router.push("/account/orders");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="mt-8 w-full max-w-xs" noValidate>
      <input
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        placeholder="New password (min. 8 characters)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="w-full rounded-xl px-4 py-3.5 text-sm outline-none"
        style={{ background: BG, border: `1px solid ${LINE}`, color: TEXT }}
      />
      {error && <p className="mt-2 text-xs" style={{ color: DATUM }}>{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="mt-4 w-full rounded-full py-3.5 text-[0.72rem] uppercase tracking-[0.2em] disabled:opacity-50"
        style={{ background: TEXT, color: BG }}
      >
        {busy ? "Saving…" : "Save new password"}
      </button>
      <p className="mt-3 text-center text-[0.66rem]" style={{ color: SUB }}>
        This link works once — request a new one from the sign-in page if it's expired.
      </p>
    </form>
  );
}
