"use client";

import { useEffect } from "react";
import { clearCart } from "@/lib/cart";

/* Clears the cart exactly once after a VERIFIED-paid order. Keyed by session_id
 * in sessionStorage so a thank-you refresh doesn't re-fire or matter. We only
 * mount this when the server has confirmed payment_status === 'paid'. */
export default function ClearCartOnSuccess({ sessionId }: { sessionId: string }) {
  useEffect(() => {
    const key = `matness_cleared_${sessionId}`;
    if (sessionStorage.getItem(key)) return;
    clearCart();
    sessionStorage.setItem(key, "1");
  }, [sessionId]);
  return null;
}
