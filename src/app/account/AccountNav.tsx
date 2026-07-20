"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { authClient } from "@/lib/auth/client";
import { LINE, SUB, TEXT, accentOnDark } from "@/components/v2/theme";

export default function AccountNav({ active }: { active: "orders" | "profile" }) {
  const router = useRouter();

  const signOut = async () => {
    try {
      await authClient.signOut();
    } catch {
      // best-effort — still navigate home even if the sign-out call itself fails
    }
    router.push("/");
    router.refresh();
  };

  const tab = (key: "orders" | "profile", href: string, label: string) => (
    <Link
      href={href}
      className="rounded-full px-3.5 py-1.5 text-[0.62rem] uppercase tracking-[0.16em]"
      style={{
        border: `1px solid ${active === key ? accentOnDark : LINE}`,
        color: active === key ? accentOnDark : SUB,
      }}
    >
      {label}
    </Link>
  );

  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-4">
        <Link href="/"><Image src="/logo.png" alt="MATNESS" width={140} height={50} className="h-6 w-auto" /></Link>
        <div className="flex gap-2">
          {tab("orders", "/account/orders", "My orders")}
          {tab("profile", "/account/profile", "Account")}
        </div>
      </div>
      <button
        type="button"
        onClick={signOut}
        className="rounded-full px-4 py-2 text-[0.62rem] uppercase tracking-[0.2em]"
        style={{ border: `1px solid ${LINE}`, color: SUB }}
      >
        Sign out
      </button>
    </header>
  );
}
