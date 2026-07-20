"use client";

import { useRouter } from "next/navigation";
import { addItem } from "@/lib/cart";
import type { OrderItemSnapshot } from "@/lib/orders";
import type { CurrencyCode } from "@/lib/pricing";
import { TEXT, BG } from "@/components/v2/theme";

export default function ReorderButton({ items, currency }: { items: OrderItemSnapshot[]; currency: string }) {
  const router = useRouter();

  const reorder = () => {
    items.forEach((li, i) => {
      addItem(
        {
          id: `reorder-${Date.now()}-${i}`,
          name: li.description,
          priceCents: Math.round(li.amount_total / (li.quantity || 1)),
          currency: currency.toUpperCase() as CurrencyCode,
          meta: {
            vehicle: "Reorder — confirm vehicle details at checkout",
            material: "",
            carType: "",
            layer: null,
            coverage: "",
          },
        },
        li.quantity
      );
    });
    router.push("/#configurator");
  };

  return (
    <button
      type="button"
      onClick={reorder}
      className="rounded-full px-6 py-3 text-[0.72rem] uppercase tracking-[0.18em]"
      style={{ background: TEXT, color: BG }}
    >
      Reorder
    </button>
  );
}
