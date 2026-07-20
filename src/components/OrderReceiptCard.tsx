import { BRASS, LINE, SUB, SURFACE, TEXT, accentOnDark, BG } from "@/components/v2/theme";

const SYMBOL: Record<string, string> = { myr: "RM", sgd: "S$", usd: "US$" };
function money(cents?: number, cur?: string): string {
  if (cents == null) return "";
  const sym = SYMBOL[(cur || "myr").toLowerCase()] || "";
  return `${sym} ${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export type ReceiptLine = { description?: string; quantity?: number; amountTotal?: number; currency?: string };

export default function OrderReceiptCard({
  items,
  amountTotal,
  currency,
  readyBy,
}: {
  items: ReceiptLine[];
  amountTotal?: number;
  currency?: string;
  readyBy?: string;
}) {
  const monoF = { fontFamily: "var(--v2-mono)" };
  const serif = { fontFamily: "var(--v2-display)" };
  return (
    <div className="mx-auto mt-9 w-full max-w-md overflow-hidden rounded-2xl text-left" style={{ border: `1px solid ${LINE}`, background: SURFACE }}>
      <div className="divide-y" style={{ borderColor: LINE }}>
        {items.map((li, i) => (
          <div key={i} className="flex items-start justify-between gap-4 p-4" style={{ borderColor: LINE }}>
            <div>
              <p className="text-sm leading-snug" style={{ color: TEXT }}>{li.description}</p>
              {li.quantity && li.quantity > 1 && (
                <p className="mt-0.5 text-[0.7rem] uppercase tracking-[0.16em]" style={{ ...monoF, color: SUB }}>Qty {li.quantity}</p>
              )}
            </div>
            <span className="shrink-0 text-sm" style={{ ...serif, color: TEXT }}>{money(li.amountTotal, li.currency || currency)}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between p-4" style={{ borderTop: `1px solid ${LINE}` }}>
        <span className="text-[0.7rem] uppercase tracking-[0.22em]" style={{ ...monoF, color: SUB }}>Total paid</span>
        <span className="text-xl" style={{ ...serif, color: accentOnDark }}>{money(amountTotal, currency)}</span>
      </div>
      {readyBy && (
        <div className="flex items-center justify-between p-4" style={{ borderTop: `1px solid ${LINE}`, background: BG }}>
          <span className="text-[0.7rem] uppercase tracking-[0.22em]" style={{ ...monoF, color: SUB }}>Ready by</span>
          <span className="text-sm" style={{ color: TEXT }}>{readyBy}</span>
        </div>
      )}
      <p className="sr-only">Brass accent {BRASS}</p>
    </div>
  );
}
