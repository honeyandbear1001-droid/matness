import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { WHATSAPP_NUMBER } from "@/lib/site";
import { deliveryWindow } from "@/lib/pricing";
import { BG, SURFACE, TEXT, SUB, BRASS, DATUM, LINE, accentOnDark } from "@/components/v2/theme";
import ClearCartOnSuccess from "./ClearCartOnSuccess";
import PurchaseConversion from "./PurchaseConversion";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Order Confirmed — MATNESS",
  description: "Your bespoke MATNESS order.",
  robots: { index: false, follow: false },
};

type StripeLineItem = { description?: string; quantity?: number; amount_total?: number; currency?: string };
type StripeSession = {
  payment_status?: string;
  status?: string;
  amount_total?: number;
  currency?: string;
  client_reference_id?: string;
  customer_details?: { email?: string; name?: string };
  line_items?: { data?: StripeLineItem[] };
};

const SYMBOL: Record<string, string> = { myr: "RM", sgd: "S$", usd: "US$" };
function money(cents?: number, cur?: string): string {
  if (cents == null) return "";
  const sym = SYMBOL[(cur || "myr").toLowerCase()] || "";
  return `${sym} ${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

async function getSession(sessionId: string): Promise<StripeSession | null> {
  const sk = process.env.STRIPE_SECRET_KEY;
  if (!sk) return null;
  try {
    const res = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=line_items`,
      { headers: { Authorization: `Bearer ${sk}` }, cache: "no-store" }
    );
    if (!res.ok) return null;
    return (await res.json()) as StripeSession;
  } catch {
    return null;
  }
}

const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "Hi MATNESS! I just placed an order and have a question about it."
)}`;

export default async function ThankYou({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; status?: string }>;
}) {
  const { session_id } = await searchParams;
  const session = session_id ? await getSession(session_id) : null;
  const paid = session?.payment_status === "paid" || session?.payment_status === "no_payment_required";
  const pending = session?.payment_status === "unpaid"; // FPX / async still clearing
  const lines = session?.line_items?.data ?? [];
  const ref = session?.client_reference_id;

  const root = {
    "--v2-display": display.style.fontFamily,
    "--v2-body": body.style.fontFamily,
    "--v2-mono": body.style.fontFamily,
    fontFamily: "var(--v2-body)",
    background: BG,
    color: TEXT,
  } as React.CSSProperties;
  const monoF = { fontFamily: "var(--v2-mono)" };
  const serif = { fontFamily: "var(--v2-display)" };

  return (
    <main className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-16 text-center" style={root}>
      {paid && session_id && <ClearCartOnSuccess sessionId={session_id} />}
      {paid && session_id && (
        <PurchaseConversion
          sessionId={session_id}
          amountTotal={session?.amount_total}
          currency={session?.currency}
          ref={ref}
        />
      )}

      <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-9 w-auto" priority />

      {paid ? (
        <>
          <div className="mt-10 flex h-16 w-16 items-center justify-center rounded-full" style={{ border: `1px solid ${BRASS}`, color: accentOnDark }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-8 w-8" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="mt-7 text-[0.66rem] uppercase tracking-[0.34em]" style={{ ...monoF, color: DATUM }}>
            Order Confirmed{ref ? ` · ${ref}` : ""}
          </p>
          <h1 className="mt-4 leading-[1.05]" style={{ ...serif, fontSize: "clamp(2rem,5vw,3rem)" }}>
            Your build is underway.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-base leading-relaxed" style={{ color: SUB }}>
            Payment received. We&rsquo;ve emailed your receipt{session?.customer_details?.email ? ` to ${session.customer_details.email}` : ""}.
            Each set is hand-made to order — yours is on the bench now.
          </p>

          {/* receipt */}
          <div className="mx-auto mt-9 w-full max-w-md overflow-hidden rounded-2xl text-left" style={{ border: `1px solid ${LINE}`, background: SURFACE }}>
            <div className="divide-y" style={{ borderColor: LINE }}>
              {lines.map((li, i) => (
                <div key={i} className="flex items-start justify-between gap-4 p-4" style={{ borderColor: LINE }}>
                  <div>
                    <p className="text-sm leading-snug" style={{ color: TEXT }}>{li.description}</p>
                    {li.quantity && li.quantity > 1 && (
                      <p className="mt-0.5 text-[0.7rem] uppercase tracking-[0.16em]" style={{ ...monoF, color: SUB }}>Qty {li.quantity}</p>
                    )}
                  </div>
                  <span className="shrink-0 text-sm" style={{ ...serif, color: TEXT }}>{money(li.amount_total, li.currency || session?.currency)}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between p-4" style={{ borderTop: `1px solid ${LINE}` }}>
              <span className="text-[0.7rem] uppercase tracking-[0.22em]" style={{ ...monoF, color: SUB }}>Total paid</span>
              <span className="text-xl" style={{ ...serif, color: accentOnDark }}>{money(session?.amount_total, session?.currency)}</span>
            </div>
            <div className="flex items-center justify-between p-4" style={{ borderTop: `1px solid ${LINE}`, background: BG }}>
              <span className="text-[0.7rem] uppercase tracking-[0.22em]" style={{ ...monoF, color: SUB }}>Ready by</span>
              <span className="text-sm" style={{ color: TEXT }}>{deliveryWindow()}</span>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center gap-4">
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center rounded-full px-7 text-[0.74rem] uppercase tracking-[0.15em]" style={{ ...monoF, border: `1px solid ${TEXT}`, color: TEXT }}>
              Questions? Message us
            </a>
            <Link href="/" className="text-sm transition-colors" style={{ color: SUB }}>← Back to home</Link>
          </div>
        </>
      ) : pending ? (
        <>
          <div className="mt-10 flex h-16 w-16 items-center justify-center rounded-full" style={{ border: `1px solid ${LINE}`, color: SUB }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-8 w-8" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z" />
            </svg>
          </div>
          <h1 className="mt-8 leading-[1.05]" style={{ ...serif, fontSize: "clamp(2rem,5vw,3rem)" }}>Payment processing.</h1>
          <p className="mx-auto mt-4 max-w-md text-base leading-relaxed" style={{ color: SUB }}>
            Your bank payment is clearing{ref ? ` (order ${ref})` : ""}. We&rsquo;ll confirm by email and start your build the moment it settles — usually within minutes for FPX.
          </p>
          <div className="mt-8 flex flex-col items-center gap-4">
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center rounded-full px-7 text-[0.74rem] uppercase tracking-[0.15em]" style={{ ...monoF, border: `1px solid ${TEXT}`, color: TEXT }}>Message us</a>
            <Link href="/" className="text-sm" style={{ color: SUB }}>← Back to home</Link>
          </div>
        </>
      ) : (
        <>
          <div className="mt-10 flex h-16 w-16 items-center justify-center rounded-full" style={{ border: `1px solid ${BRASS}`, color: accentOnDark }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-8 w-8" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="mt-8 leading-[1.05]" style={{ ...serif, fontSize: "clamp(2rem,5vw,3rem)" }}>Thanks — we&rsquo;ve got you.</h1>
          <p className="mx-auto mt-4 max-w-md text-base leading-relaxed" style={{ color: SUB }}>
            If you were checking out and something looked off, your build is saved. Message us and we&rsquo;ll finish your order or answer any fitment question.
          </p>
          <div className="mt-8 flex flex-col items-center gap-4">
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center rounded-full px-7 text-[0.74rem] uppercase tracking-[0.15em]" style={{ ...monoF, background: TEXT, color: BG }}>Open WhatsApp</a>
            <Link href="/" className="text-sm" style={{ color: SUB }}>← Back to home</Link>
          </div>
        </>
      )}
    </main>
  );
}
