// src/app/account/orders/page.tsx
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { createServerSupabase } from "@/lib/supabase/server";
import { listOrdersForCustomer } from "@/lib/orders";
import { BG, TEXT, SUB, SURFACE, LINE, BRASS, DATUM, accentOnDark } from "@/components/v2/theme";
import AccountNav from "../AccountNav";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "My Orders — MATNESS",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

const SYMBOL: Record<string, string> = { myr: "RM", sgd: "S$", usd: "US$" };
function money(cents?: number, cur?: string): string {
  if (cents == null) return "";
  const sym = SYMBOL[(cur || "myr").toLowerCase()] || "";
  return `${sym} ${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

const STATUS_LABEL: Record<string, string> = {
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default async function OrdersPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/account/login");

  const orders = await listOrdersForCustomer(user.id);

  const root = {
    "--v2-display": display.style.fontFamily,
    "--v2-body": body.style.fontFamily,
    "--v2-mono": body.style.fontFamily,
    fontFamily: "var(--v2-body)",
    background: BG,
    color: TEXT,
  } as React.CSSProperties;

  return (
    <main className="min-h-[100svh] px-4 pb-24 pt-8 sm:px-8" style={root}>
      <div className="mx-auto w-full max-w-2xl">
        <AccountNav active="orders" />
        <h1 className="mt-6 text-2xl" style={{ fontFamily: "var(--v2-display)" }}>My orders</h1>

        {orders.length === 0 ? (
          <p className="mt-10 text-sm" style={{ color: SUB }}>
            No orders yet.{" "}
            <Link href="/#configurator" className="underline" style={{ color: accentOnDark }}>Build your set →</Link>
          </p>
        ) : (
          <div className="mt-8 flex flex-col gap-4">
            {orders.map((o) => {
              const chip =
                o.status === "shipped" || o.status === "delivered"
                  ? { border: BRASS, color: accentOnDark }
                  : o.status === "cancelled"
                    ? { border: DATUM, color: DATUM }
                    : { border: LINE, color: SUB };
              return (
                <Link
                  key={o.id}
                  href={`/account/orders/${encodeURIComponent(o.id)}`}
                  className="flex items-center justify-between gap-4 rounded-2xl px-5 py-4 transition-colors"
                  style={{ background: SURFACE, border: `1px solid ${LINE}` }}
                >
                  <div>
                    <p className="text-sm" style={{ color: TEXT }}>
                      {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                    <p className="mt-1 text-xs" style={{ color: SUB }}>
                      {o.items.length} item{o.items.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full px-3 py-1 text-[0.6rem] uppercase tracking-[0.2em]" style={{ border: `1px solid ${chip.border}`, color: chip.color }}>
                      {STATUS_LABEL[o.status] ?? o.status}
                    </span>
                    <span className="text-sm" style={{ color: TEXT }}>{money(o.amount_total_cents, o.currency)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
