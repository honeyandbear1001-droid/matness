import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Image from "next/image";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { auth } from "@/lib/auth/server";
import { site, partnerProgram as pp } from "@/lib/site";
import {
  getDealerForUser,
  getDealerSales,
  listOrdersForDealer,
  listTierPricing,
  nextTierProgress,
  ROLLING_WINDOW_DAYS,
} from "@/lib/dealers";
import { BG, SURFACE, TEXT, SUB, BRASS, DATUM, LINE } from "@/components/v2/theme";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Partner Dashboard — MATNESS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const SYMBOL: Record<string, string> = { myr: "RM", sgd: "S$", usd: "US$" };
function money(cents: number, cur: string): string {
  const sym = SYMBOL[(cur || "myr").toLowerCase()] || `${(cur || "").toUpperCase()} `;
  return `${sym} ${(cents / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

function date(iso: string): string {
  return new Date(iso).toLocaleDateString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function DealerDashboard() {
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user) redirect("/account/login?next=/partners/dashboard");

  const dealer = await getDealerForUser(user.id);

  const root = {
    background: BG,
    color: TEXT,
    fontFamily: body.style.fontFamily,
  } as React.CSSProperties;
  const serif = { fontFamily: display.style.fontFamily };
  const label = {
    fontSize: "0.62rem",
    letterSpacing: "0.24em",
    textTransform: "uppercase" as const,
    color: SUB,
  };

  /* Signed in, but not a partner. Not an error — this is a retail customer who
   * found the URL, so point them at the programme rather than a 403. */
  if (!dealer) {
    return (
      <main className="min-h-[100svh] px-5 py-20 sm:px-8" style={root}>
        <div className="mx-auto max-w-lg text-center">
          <Image src="/logo.png" alt="MATNESS" width={180} height={65} className="mx-auto h-9 w-auto" />
          <h1 className="mt-8 text-3xl" style={serif}>Not a partner account</h1>
          <p className="mt-4 text-sm leading-relaxed" style={{ color: SUB }}>
            This dashboard is for MATNESS Founding Partners. If you have applied and been
            approved, make sure you are signed in with the same email you gave us.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <a
              href="/partners"
              className="inline-flex min-h-[48px] items-center justify-center rounded-full px-6 text-[0.68rem] uppercase tracking-[0.16em]"
              style={{ background: TEXT, color: BG }}
            >
              About the programme
            </a>
            <a
              href="/account/orders"
              className="inline-flex min-h-[48px] items-center justify-center rounded-full px-6 text-[0.68rem] uppercase tracking-[0.16em]"
              style={{ border: `1px solid ${LINE}`, color: TEXT }}
            >
              My orders
            </a>
          </div>
        </div>
      </main>
    );
  }

  const [sales, pricing, orders] = await Promise.all([
    getDealerSales(dealer.id),
    listTierPricing(),
    listOrdersForDealer(dealer.id, 20),
  ]);

  const terms = pricing.find((p) => p.tier === dealer.tier);
  const progress = nextTierProgress(dealer.tier, sales.sets180d, pricing);
  const benefits = pp.tiers.rows.find(
    (r) => r.name.toLowerCase() === (terms?.label ?? "").toLowerCase()
  )?.benefits ?? [];

  const stat = (k: string, v: string, sub?: string) => (
    <div
      key={k}
      className="rounded-2xl px-5 py-5"
      style={{ background: SURFACE, border: `1px solid ${LINE}` }}
    >
      <p style={label}>{k}</p>
      <p className="mt-2 text-2xl" style={serif}>{v}</p>
      {sub && <p className="mt-1 text-[0.72rem]" style={{ color: SUB }}>{sub}</p>}
    </div>
  );

  return (
    <main className="min-h-[100svh] px-5 pb-24 pt-8 sm:px-8" style={root}>
      <div className="mx-auto w-full max-w-3xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <a href="/" aria-label="MATNESS home">
              <Image src="/logo.png" alt="MATNESS" width={160} height={58} className="h-7 w-auto" priority />
            </a>
            <span style={{ ...label, color: BRASS }}>Partner Dashboard</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/partners/build"
              className="rounded-full px-4 py-2 text-[0.62rem] uppercase tracking-[0.2em]"
              style={{ background: TEXT, color: BG }}
            >
              Place an order
            </a>
            <a
              href="/account/profile"
              className="rounded-full px-4 py-2 text-[0.62rem] uppercase tracking-[0.2em]"
              style={{ border: `1px solid ${LINE}`, color: SUB }}
            >
              Account
            </a>
          </div>
        </header>

        <section className="mt-10">
          <p style={label}>{dealer.business_name}</p>
          <h1 className="mt-3 text-4xl leading-tight" style={serif}>
            {terms?.label ?? dealer.tier}
          </h1>
          {dealer.status !== "active" && (
            <p
              className="mt-4 rounded-xl px-4 py-3 text-sm"
              style={{ border: `1px solid ${DATUM}66`, color: TEXT }}
            >
              {dealer.status === "pending"
                ? "Your partnership is being set up. Orders are at standard pricing until it is activated — we will be in touch."
                : "This partner account is suspended. Please contact us to reactivate it."}
            </p>
          )}
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {stat(
            `Sets · last ${ROLLING_WINDOW_DAYS} days`,
            String(sales.sets180d),
            `${sales.orders180d} order${sales.orders180d === 1 ? "" : "s"}`
          )}
          {stat("Lifetime sets", String(sales.lifetimeSets), `${sales.lifetimeOrders} orders all time`)}
          {stat("Review due", date(dealer.tier_review_due_at), "Tier is reviewed every 6 months")}
        </section>

        {/* --- Progress to next tier ------------------------------------- */}
        <section className="mt-8">
          <div
            className="rounded-2xl px-6 py-6"
            style={{ background: SURFACE, border: `1px solid ${LINE}` }}
          >
            {progress ? (
              <>
                <p style={label}>Progress to {progress.next.label}</p>
                <p className="mt-3 text-lg" style={serif}>
                  {sales.sets180d} of {progress.next.sets_required} sets
                  {progress.remaining > 0 ? (
                    <span style={{ color: SUB }}> · {progress.remaining} to go</span>
                  ) : (
                    <span style={{ color: BRASS }}> · requirement met</span>
                  )}
                </p>
                <div
                  className="mt-4 h-1.5 w-full overflow-hidden rounded-full"
                  style={{ background: "rgba(255,255,255,0.08)" }}
                  role="progressbar"
                  aria-valuenow={progress.pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Progress to ${progress.next.label}`}
                >
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${progress.pct}%`, background: BRASS }}
                  />
                </div>
                <p className="mt-4 text-[0.72rem] leading-relaxed" style={{ color: SUB }}>
                  Counted over a rolling {ROLLING_WINDOW_DAYS} days. Meeting a requirement does not
                  change your tier automatically — tiers are reviewed with you every six months.
                </p>
              </>
            ) : (
              <>
                <p style={label}>Top tier</p>
                <p className="mt-3 text-lg" style={serif}>
                  You are at the highest partnership tier.
                </p>
                <p className="mt-3 text-[0.72rem] leading-relaxed" style={{ color: SUB }}>
                  {sales.sets180d} sets in the last {ROLLING_WINDOW_DAYS} days.
                </p>
              </>
            )}
          </div>
        </section>

        {/* --- Benefits --------------------------------------------------- */}
        {benefits.length > 0 && (
          <section className="mt-8">
            <h2 style={label}>Your benefits</h2>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {benefits.map((b) => (
                <li
                  key={b}
                  className="rounded-xl px-4 py-3 text-sm"
                  style={{ border: `1px solid ${LINE}`, background: SURFACE }}
                >
                  {b}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* --- Orders ----------------------------------------------------- */}
        <section className="mt-10">
          <h2 style={label}>Recent orders</h2>
          {orders.length === 0 ? (
            <p className="mt-4 text-sm" style={{ color: SUB }}>
              No orders yet.{" "}
              <a href="/partners/build" style={{ color: BRASS }}>Place your first order →</a>
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th className="py-2 text-left font-normal" style={label}>Date</th>
                    <th className="py-2 text-left font-normal" style={label}>Items</th>
                    <th className="py-2 text-left font-normal" style={label}>Sets</th>
                    <th className="py-2 text-left font-normal" style={label}>Total</th>
                    <th className="py-2 text-left font-normal" style={label}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} style={{ borderTop: `1px solid ${LINE}` }}>
                      <td className="py-3 pr-3 whitespace-nowrap">{date(o.created_at)}</td>
                      <td className="py-3 pr-3" style={{ color: SUB }}>
                        {(o.items ?? [])
                          .map((i) => `${i.description}${i.quantity > 1 ? ` ×${i.quantity}` : ""}`)
                          .join(", ") || "—"}
                      </td>
                      <td className="py-3 pr-3">{o.set_count}</td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        {money(o.amount_total_cents, o.currency)}
                      </td>
                      <td className="py-3 capitalize" style={{ color: SUB }}>{o.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="mt-14 border-t pt-6 text-[0.72rem] leading-relaxed" style={{ borderColor: LINE, color: SUB }}>
          Questions about your partnership? WhatsApp or call{" "}
          <a href={`tel:${site.phoneDisplay.replace(/\s/g, "")}`} style={{ color: BRASS }}>
            {site.phoneDisplay}
          </a>
          .
        </footer>
      </div>
    </main>
  );
}
