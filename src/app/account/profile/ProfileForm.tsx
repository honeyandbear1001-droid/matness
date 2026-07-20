"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import type { ShippingAddress } from "@/lib/profiles";
import { BG, TEXT, SUB, DATUM, LINE, BRASS } from "@/components/v2/theme";

type Props = {
  initial: { name: string; phone: string; shipping_address: ShippingAddress };
};

export default function ProfileForm({ initial }: Props) {
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone);
  const [addr, setAddr] = useState<ShippingAddress>(initial.shipping_address);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  const input = { background: BG, border: `1px solid ${LINE}`, color: TEXT } as React.CSSProperties;
  const label = { fontSize: "0.62rem", letterSpacing: "0.2em", textTransform: "uppercase" as const, color: SUB };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, shipping_address: addr }),
    });
    setBusy(false);
    setSaved(res.ok);
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    setPwMsg(null);
    try {
      const { error } = await authClient.changePassword({ newPassword, currentPassword });
      setPwBusy(false);
      setPwMsg(error ? (error.message ?? "Could not update password.") : "Password updated.");
      if (!error) {
        setNewPassword("");
        setCurrentPassword("");
      }
    } catch {
      setPwBusy(false);
      setPwMsg("Could not update password. Please try again.");
    }
  };

  return (
    <div className="mt-8 flex flex-col gap-8">
      <form onSubmit={save} className="rounded-2xl p-5" style={{ background: "transparent", border: `1px solid ${LINE}` }}>
        <p style={label}>Details</p>
        <div className="mt-3 grid gap-3">
          <input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
          <input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
          <input placeholder="Address line 1" value={addr.line1 ?? ""} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
          <input placeholder="Address line 2 (optional)" value={addr.line2 ?? ""} onChange={(e) => setAddr({ ...addr, line2: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="City" value={addr.city ?? ""} onChange={(e) => setAddr({ ...addr, city: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
            <input placeholder="Postal code" value={addr.postalCode ?? ""} onChange={(e) => setAddr({ ...addr, postalCode: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="State" value={addr.state ?? ""} onChange={(e) => setAddr({ ...addr, state: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
            <input placeholder="Country" value={addr.country ?? ""} onChange={(e) => setAddr({ ...addr, country: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none" style={input} />
          </div>
        </div>
        <button type="submit" disabled={busy} className="mt-4 rounded-full px-6 py-2.5 text-[0.68rem] uppercase tracking-[0.18em] disabled:opacity-50" style={{ background: TEXT, color: BG }}>
          {busy ? "Saving…" : "Save details"}
        </button>
        {saved && <span className="ml-3 text-xs" style={{ color: BRASS }}>Saved.</span>}
      </form>

      <form onSubmit={changePassword} className="rounded-2xl p-5" style={{ border: `1px solid ${LINE}` }}>
        <p style={label}>Change password</p>
        <input
          type="password"
          placeholder="Current password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="mt-3 w-full max-w-xs rounded-lg px-4 py-3 text-sm outline-none"
          style={input}
        />
        <input
          type="password"
          minLength={8}
          placeholder="New password (min. 8 characters)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="mt-3 w-full max-w-xs rounded-lg px-4 py-3 text-sm outline-none"
          style={input}
        />
        <div className="mt-3">
          <button type="submit" disabled={pwBusy || newPassword.length < 8 || currentPassword.length === 0} className="rounded-full px-6 py-2.5 text-[0.68rem] uppercase tracking-[0.18em] disabled:opacity-50" style={{ border: `1px solid ${LINE}`, color: TEXT }}>
            {pwBusy ? "Updating…" : "Update password"}
          </button>
          {pwMsg && (
            <span className="ml-3 text-xs" style={{ color: pwMsg === "Password updated." ? BRASS : DATUM }}>{pwMsg}</span>
          )}
        </div>
      </form>
    </div>
  );
}
