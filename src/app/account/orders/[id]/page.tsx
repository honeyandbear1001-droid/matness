// src/app/account/orders/[id]/page.tsx
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { createServerSupabase } from "@/lib/supabase/server";
import { getOrderById } from "@/lib/orders";
import { deliveryWindow } from "@/lib/pricing";
import { BG, TEXT, SUB, accentOnDark } from "@/components/v2/theme";
import OrderReceiptCard from "@/components/OrderReceiptCard";
import AccountNav from "../../AccountNav";
import ReorderButton from "./ReorderButton";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Order Details — MATNESS",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/account/login");

  const order = await getOrderById(id);
  // Ownership check — never trust the URL alone. A missing order and someone
  // else's order both 404, so an attacker can't distinguish "doesn't exist"
  // from "exists but isn't yours."
  if (!order || order.customer_id !== user.id) notFound();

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
      <div className="mx-auto w-full max-w-md text-center">
        <AccountNav active="orders" />
        <p className="mt-8 text-xs" style={{ color: SUB }}>
          <Link href="/account/orders" style={{ color: accentOnDark }}>← All orders</Link>
        </p>
        <h1 className="mt-4 text-2xl" style={{ fontFamily: "var(--v2-display)" }}>
          {order.id} · {STATUS_LABEL[order.status] ?? order.status}
        </h1>

        <OrderReceiptCard
          items={order.items.map((i) => ({ description: i.description, quantity: i.quantity, amountTotal: i.amount_total, currency: i.currency }))}
          amountTotal={order.amount_total_cents}
          currency={order.currency}
          readyBy={order.status === "processing" ? deliveryWindow(new Date(order.created_at)) : undefined}
        />

        {order.status === "shipped" && order.ship_tracking && (
          <p className="mt-4 text-sm" style={{ color: SUB }}>
            {order.ship_carrier} · {order.ship_tracking}
            {order.ship_tracking_url && (
              <>
                {" · "}
                <a href={order.ship_tracking_url} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: accentOnDark }}>track ↗</a>
              </>
            )}
          </p>
        )}

        <div className="mt-6">
          <ReorderButton items={order.items} currency={order.currency} />
        </div>
      </div>
    </main>
  );
}
