"use client";

import { useEffect } from "react";
import { trackPurchase } from "@/lib/analytics";

/* Fires the Google Ads + GA4 purchase conversion exactly once for a
 * VERIFIED-paid order. Keyed by session_id in sessionStorage so a thank-you
 * refresh doesn't double-count. Only mounted when the server confirmed
 * payment_status === 'paid'. */
export default function PurchaseConversion({
  sessionId,
  amountTotal,
  currency,
  ref,
}: {
  sessionId: string;
  amountTotal?: number;
  currency?: string;
  ref?: string;
}) {
  useEffect(() => {
    const key = `matness_purchase_tracked_${sessionId}`;
    if (sessionStorage.getItem(key)) return;
    trackPurchase({ valueCents: amountTotal, currency, transactionId: ref || sessionId });
    sessionStorage.setItem(key, "1");
  }, [sessionId, amountTotal, currency, ref]);
  return null;
}
