import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Image from "next/image";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { ADMIN_COOKIE, verifySessionValue } from "@/lib/adminAuth";
import { listCompletedSessions, shippingDetails, type StripeSession, type StripeAddress } from "@/lib/stripe";
import { listOrdersForAdmin, ordersConfigured, existingOrderIds, type OrderRow } from "@/lib/orders";
import { BG, SURFACE, SURFACE2, TEXT, SUB, BRASS, DATUM, LINE, accentOnDark } from "@/components/v2/theme";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Dashboard — Orders — MATNESS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const SYMBOL: Record<string, string> = { myr: "RM", sgd: "S$", usd: "US$" };
function money(cents?: number, cur?: string): string {
  if (cents == null) return "";
  const sym = SYMBOL[(cur || "myr").toLowerCase()] || (cur || "").toUpperCase() + " ";
  return `${sym} ${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function when(unix?: number): string {
  if (!unix) return "";
  return new Date(unix * 1000).toLocaleString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type OrderStatus = "to_fulfil" | "shipped" | "pending_payment" | "not_recorded";

// One shape the whole page renders, regardless of source (orders table vs
// a still-clearing Stripe session that hasn't reached the table yet).
type AdminOrder = {
  id: string;
  ref: string;
  created: number; // unix seconds
  status: OrderStatus;
  amountTotal?: number;
  currency?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  shipName?: string | null;
  shipAddress?: StripeAddress | null;
  items: { description?: string; quantity?: number; amountTotal?: number; currency?: string }[];
  shippedAt?: string | null;
  shipCarrier?: string | null;
  shipTracking?: string | null;
  shipTrackingUrl?: string | null;
};

function fromOrderRow(o: OrderRow): AdminOrder {
  const ship = o.shipping as { name?: string | null; address?: AdminOrder["shipAddress"] } | null;
  return {
    id: o.id,
    ref: o.id,
    created: Math.floor(new Date(o.created_at).getTime() / 1000),
    status: o.status === "shipped" || o.status === "delivered" ? "shipped" : "to_fulfil",
    amountTotal: o.amount_total_cents,
    currency: o.currency,
    customerName: o.customer_name ?? undefined,
    customerEmail: o.guest_email,
    customerPhone: o.customer_phone ?? undefined,
    shipName: ship?.name ?? null,
    shipAddress: ship?.address,
    items: o.items.map((i) => ({ description: i.description, quantity: i.quantity, amountTotal: i.amount_total, currency: i.currency })),
    shippedAt: o.shipped_at,
    shipCarrier: o.ship_carrier,
    shipTracking: o.ship_tracking,
    shipTrackingUrl: o.ship_tracking_url,
  };
}

function fromSession(s: StripeSession, status: OrderStatus): AdminOrder {
  const ship = shippingDetails(s);
  return {
    id: s.id,
    ref: s.client_reference_id || s.id,
    created: s.created ?? 0,
    status,
    amountTotal: s.amount_total,
    currency: s.currency,
    customerName: s.customer_details?.name ?? undefined,
    customerEmail: s.customer_details?.email ?? undefined,
    customerPhone: s.customer_details?.phone ?? undefined,
    shipName: ship?.name,
    shipAddress: ship?.address,
    items: (s.line_items?.data ?? []).map((li) => ({ description: li.description, quantity: li.quantity, amountTotal: li.amount_total, currency: li.currency })),
  };
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  to_fulfil: "To fulfil",
  shipped: "Shipped",
  pending_payment: "Payment pending",
  not_recorded: "Paid · not recorded",
};

type Filter = OrderStatus | "all";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "to_fulfil", label: "To fulfil" },
  { key: "shipped", label: "Shipped" },
  { key: "pending_payment", label: "Pending" },
  { key: "not_recorded", label: "Not recorded" },
];

export default async function AdminOrders({
  searchParams,
}: {
  searchParams: Promise<{
    shipped?: string;
    confirmed?: string;
    error?: string;
    ref?: string;
    noemail?: string;
    filter?: string;
    synced?: string;
    emailed?: string;
    failed?: string;
    recorded?: string;
  }>;
}) {
  const jar = await cookies();
  if (!verifySessionValue(jar.get(ADMIN_COOKIE)?.value)) redirect("/admin/login");
  const flash = await searchParams;

  const stripeConfigured = !!process.env.STRIPE_SECRET_KEY;
  const emailConfigured = !!process.env.RESEND_API_KEY;
  const stripeTest = (process.env.STRIPE_SECRET_KEY || "").startsWith("sk_test");
  const stripeBase = `https://dashboard.stripe.com${stripeTest ? "/test" : ""}`;

  const dbRows = await listOrdersForAdmin(100);
  const sessions = stripeConfigured ? await listCompletedSessions(100) : [];
  const pendingSessions = sessions.filter((s) => s.payment_status === "unpaid");
  // Paid in Stripe but no order row (e.g. the webhook never arrived). Only
  // computed when the database is reachable, so a DB outage doesn't flag all.
  const paidSessions = sessions.filter((s) => s.payment_status === "paid" || s.payment_status === "no_payment_required");
  const dbIds = new Set(dbRows.map((o) => o.id));
  const known = ordersConfigured() ? await existingOrderIds(paidSessions.map((s) => s.id)) : null;
  const unrecorded = known ? paidSessions.filter((s) => !dbIds.has(s.id) && !known.has(s.id)) : [];

  const orders: AdminOrder[] = [
    ...dbRows.map(fromOrderRow),
    ...pendingSessions.map((s) => fromSession(s, "pending_payment")),
    ...unrecorded.map((s) => fromSession(s, "not_recorded")),
  ].sort((a, b) => b.created - a.created);

  const counts = { to_fulfil: 0, shipped: 0, pending_payment: 0, not_recorded: 0 };
  orders.forEach((o) => counts[o.status]++);

  // Revenue = sum of cleared (non-pending) orders, grouped by currency so a mix
  // of MYR/SGD orders is never silently added together.
  const revenue: Record<string, number> = {};
  orders.forEach((o) => {
    if (o.status !== "pending_payment" && o.amountTotal && o.currency) {
      const cur = o.currency.toLowerCase();
      revenue[cur] = (revenue[cur] || 0) + o.amountTotal;
    }
  });
  const revenueLabel =
    Object.entries(revenue)
      .map(([cur, cents]) => money(cents, cur))
      .join("  ·  ") || money(0, "myr");

  const activeFilter: Filter = (["to_fulfil", "shipped", "pending_payment", "not_recorded"] as string[]).includes(flash.filter ?? "")
    ? (flash.filter as Filter)
    : "all";
  const shown = activeFilter === "all" ? orders : orders.filter((o) => o.status === activeFilter);

  const root = {
    background: BG,
    color: TEXT,
    fontFamily: body.style.fontFamily,
  } as React.CSSProperties;
  const serif = { fontFamily: display.style.fontFamily };
  const label = { fontSize: "0.62rem", letterSpacing: "0.24em", textTransform: "uppercase" as const, color: SUB };
  const input = {
    background: BG,
    border: `1px solid ${LINE}`,
    color: TEXT,
  } as React.CSSProperties;

  return (
    <main className="min-h-[100svh] px-4 pb-24 pt-8 sm:px-8" style={root}>
      <div className="mx-auto w-full max-w-3xl">
        {/* header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Image src="/logo.png" alt="MATNESS" width={160} height={58} className="h-7 w-auto" priority />
            <span style={{ ...label, color: BRASS }}>Orders · Dashboard</span>
          </div>
          <form method="POST" action="/api/admin/logout">
            <button type="submit" className="rounded-full px-4 py-2 text-[0.62rem] uppercase tracking-[0.2em]" style={{ border: `1px solid ${LINE}`, color: SUB }}>
              Log out
            </button>
          </form>
        </header>

        {/* Stripe quick-links */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span style={{ ...label, color: SUB }}>Stripe{stripeTest ? " (test)" : ""} ↗</span>
          {[
            { href: `${stripeBase}/payments`, label: "Payments" },
            { href: `${stripeBase}/payouts`, label: "Payouts" },
            { href: `${stripeBase}/refunds`, label: "Refunds" },
            { href: `${stripeBase}/balance`, label: "Balance" },
          ].map((l) => (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full px-3 py-1 text-[0.62rem] uppercase tracking-[0.16em]"
              style={{ border: `1px solid ${LINE}`, color: SUB }}
            >
              {l.label}
            </a>
          ))}
        </div>

        {/* flash messages */}
        {flash.shipped && (
          <p className="mt-6 rounded-xl px-4 py-3 text-sm" style={{ border: `1px solid ${BRASS}`, color: accentOnDark }}>
            ✓ {flash.shipped} marked as shipped{flash.noemail ? " (no customer email on file — nothing sent)" : " — the customer has been emailed"}.
          </p>
        )}
        {flash.synced && (
          <p className="mt-6 rounded-xl px-4 py-3 text-sm" style={{ border: `1px solid ${flash.failed && flash.failed !== "0" ? DATUM : BRASS}`, color: flash.failed && flash.failed !== "0" ? DATUM : accentOnDark }}>
            Synced {flash.synced} paid Stripe order(s): {flash.recorded ?? 0} recorded or already present, {flash.emailed ?? 0} had
            missing emails sent, {flash.failed ?? 0} had a problem
            {flash.failed && flash.failed !== "0" ? " — see the Vercel logs (lines starting [order]) and try again." : "."}
          </p>
        )}
        <form method="POST" action="/api/admin/sync-orders" className="mt-5 flex flex-wrap items-center gap-2">
          <input type="hidden" name="days" value="30" />
          <button
            type="submit"
            className="rounded-full px-4 py-2 text-[0.62rem] uppercase tracking-[0.16em]"
            style={{ border: `1px solid ${counts.not_recorded > 0 ? DATUM : LINE}`, color: counts.not_recorded > 0 ? DATUM : SUB }}
          >
            Sync paid orders from Stripe (last 30 days)
          </button>
          <span className="text-xs" style={{ color: SUB }}>
            Records any paid order missing here and sends any confirmation / shop email not yet sent. Safe to press twice.
          </span>
        </form>
        {flash.confirmed && (
          <p className="mt-6 rounded-xl px-4 py-3 text-sm" style={{ border: `1px solid ${BRASS}`, color: accentOnDark }}>
            ✓ Confirmation email re-sent for {flash.confirmed}.
          </p>
        )}
        {flash.error && (
          <p className="mt-6 rounded-xl px-4 py-3 text-sm" style={{ border: `1px solid ${DATUM}`, color: DATUM }}>
            Something went wrong ({flash.error}
            {flash.ref ? ` · ${flash.ref}` : ""}). The order was NOT updated — try again.
          </p>
        )}
        {!emailConfigured && (
          <p className="mt-6 rounded-xl px-4 py-3 text-sm" style={{ border: `1px solid ${LINE}`, color: SUB }}>
            Customer emails are OFF — set <span style={{ color: TEXT }}>RESEND_API_KEY</span> in Vercel to turn on
            confirmation &amp; shipping emails. Marking orders shipped still works.
          </p>
        )}

        {/* revenue + counts */}
        <div className="mt-8 rounded-2xl p-5" style={{ background: SURFACE, border: `1px solid ${BRASS}` }}>
          <p style={{ ...label, color: BRASS }}>Revenue · cleared orders</p>
          <p className="mt-1 text-3xl" style={{ ...serif, color: accentOnDark }}>{revenueLabel}</p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(Object.keys(counts) as OrderStatus[]).map((k) => (
            <div key={k} className="rounded-2xl p-4" style={{ background: SURFACE, border: `1px solid ${LINE}` }}>
              <p style={label}>{STATUS_LABEL[k]}</p>
              <p className="mt-1 text-2xl" style={{ ...serif, color: k === "to_fulfil" && counts[k] > 0 ? accentOnDark : TEXT }}>
                {counts[k]}
              </p>
            </div>
          ))}
        </div>

        {/* filter tabs */}
        {orders.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {FILTERS.map((f) => {
              const n = f.key === "all" ? orders.length : counts[f.key];
              const active = f.key === activeFilter;
              return (
                <a
                  key={f.key}
                  href={f.key === "all" ? "/admin" : `/admin?filter=${f.key}`}
                  className="rounded-full px-3.5 py-1.5 text-[0.62rem] uppercase tracking-[0.16em]"
                  style={{
                    border: `1px solid ${active ? BRASS : LINE}`,
                    color: active ? accentOnDark : SUB,
                    background: active ? SURFACE2 : "transparent",
                  }}
                >
                  {f.label} · {n}
                </a>
              );
            })}
          </div>
        )}

        {/* orders */}
        {orders.length === 0 ? (
          <p className="mt-10 text-sm" style={{ color: SUB }}>
            No orders yet. They&rsquo;ll appear here the moment a checkout completes.
          </p>
        ) : shown.length === 0 ? (
          <p className="mt-10 text-sm" style={{ color: SUB }}>
            No orders in “{STATUS_LABEL[activeFilter as OrderStatus] ?? activeFilter}”.{" "}
            <a href="/admin" className="underline" style={{ color: accentOnDark }}>Show all</a>
          </p>
        ) : (
          <div className="mt-8 flex flex-col gap-5">
            {shown.map((o) => {
              const st = o.status;
              const ref = o.ref;
              const a = o.shipAddress;
              const phone = o.customerPhone || "";
              const waDigits = phone.replace(/[^0-9]/g, "");
              const stripeUrl = st === "pending_payment" ? `${stripeBase}/payments` : null;
              const chip =
                st === "shipped"
                  ? { border: BRASS, color: accentOnDark }
                  : st === "pending_payment"
                    ? { border: LINE, color: SUB }
                    : st === "not_recorded"
                      ? { border: DATUM, color: DATUM }
                    : { border: DATUM, color: DATUM };
              return (
                <section key={o.id} className="overflow-hidden rounded-2xl" style={{ background: SURFACE, border: `1px solid ${LINE}` }}>
                  {/* top row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4" style={{ borderBottom: `1px solid ${LINE}` }}>
                    <div>
                      <p className="text-sm" style={{ color: TEXT }}>{ref}</p>
                      <p className="mt-0.5 text-xs" style={{ color: SUB }}>{when(o.created)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="rounded-full px-3 py-1 text-[0.6rem] uppercase tracking-[0.2em]" style={{ border: `1px solid ${chip.border}`, color: chip.color }}>
                        {STATUS_LABEL[st]}
                      </span>
                      <div className="text-right">
                        <span className="block text-lg" style={{ ...serif, color: accentOnDark }}>{money(o.amountTotal, o.currency)}</span>
                        {stripeUrl && (
                          <a href={stripeUrl} target="_blank" rel="noopener noreferrer" className="text-[0.62rem] uppercase tracking-[0.16em] underline" style={{ color: SUB }}>
                            Open in Stripe ↗
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-0 sm:grid-cols-2">
                    {/* customer */}
                    <div className="px-5 py-4" style={{ borderBottom: `1px solid ${LINE}` }}>
                      <p style={label}>Customer</p>
                      <p className="mt-1.5 text-sm" style={{ color: TEXT }}>{o.customerName || "—"}</p>
                      {o.customerEmail && (
                        <a href={`mailto:${o.customerEmail}`} className="mt-0.5 block text-xs underline" style={{ color: SUB }}>
                          {o.customerEmail}
                        </a>
                      )}
                      {phone && (
                        <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noopener noreferrer" className="mt-0.5 block text-xs underline" style={{ color: SUB }}>
                          {phone} · WhatsApp ↗
                        </a>
                      )}
                    </div>
                    {/* address */}
                    <div className="px-5 py-4" style={{ borderBottom: `1px solid ${LINE}` }}>
                      <p style={label}>Ship to</p>
                      {a?.line1 ? (
                        <p className="mt-1.5 text-xs leading-relaxed" style={{ color: TEXT }}>
                          {[o.shipName, a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(" "), [a.state, a.country].filter(Boolean).join(", ")]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      ) : (
                        <p className="mt-1.5 text-xs" style={{ color: SUB }}>No address collected</p>
                      )}
                    </div>
                  </div>

                  {/* items */}
                  <div className="px-5 py-4" style={{ borderBottom: `1px solid ${LINE}` }}>
                    <p style={label}>Build</p>
                    <ul className="mt-1.5 flex flex-col gap-1">
                      {o.items.map((li, i) => (
                        <li key={i} className="flex items-baseline justify-between gap-4 text-sm" style={{ color: TEXT }}>
                          <span>
                            {li.description}
                            {li.quantity && li.quantity > 1 ? ` ×${li.quantity}` : ""}
                          </span>
                          <span className="shrink-0 text-xs" style={{ color: SUB }}>{money(li.amountTotal, li.currency || o.currency)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* fulfilment */}
                  <div className="px-5 py-4" style={{ background: SURFACE2 }}>
                    {st === "shipped" ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs leading-relaxed" style={{ color: SUB }}>
                          Shipped {o.shippedAt ? when(Math.floor(Date.parse(o.shippedAt) / 1000)) : ""}
                          {o.shipCarrier ? ` · ${o.shipCarrier}` : ""}
                          {o.shipTracking ? ` · ${o.shipTracking}` : ""}
                          {o.shipTrackingUrl ? (
                            <>
                              {" · "}
                              <a href={o.shipTrackingUrl} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: accentOnDark }}>
                                track ↗
                              </a>
                            </>
                          ) : null}
                        </p>
                        <ResendButton sessionId={o.id} sub={SUB} line={LINE} />
                      </div>
                    ) : st === "not_recorded" ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs leading-relaxed" style={{ color: DATUM }}>
                          Paid in Stripe but not in the orders database, so emails may not have gone out. Press
                          &ldquo;Sync paid orders from Stripe&rdquo; above to record it and send anything missing.
                        </p>
                        <ResendButton sessionId={o.id} sub={SUB} line={LINE} />
                      </div>
                    ) : st === "pending_payment" ? (
                      <p className="text-xs" style={{ color: SUB }}>
                        Bank payment still clearing (FPX can take a few minutes). It&rsquo;ll appear as &ldquo;To fulfil&rdquo; here automatically once it clears.
                      </p>
                    ) : (
                      <div className="flex flex-wrap items-end gap-2.5">
                      <form method="POST" action="/api/admin/ship" className="flex flex-1 flex-wrap items-end gap-2.5">
                        <input type="hidden" name="session_id" value={o.id} />
                        <div className="flex min-w-[7.5rem] flex-1 flex-col gap-1">
                          <label style={label}>Courier</label>
                          <input name="carrier" placeholder="e.g. J&T / DHL" className="rounded-lg px-3 py-2 text-sm outline-none" style={input} />
                        </div>
                        <div className="flex min-w-[8.5rem] flex-1 flex-col gap-1">
                          <label style={label}>Tracking no.</label>
                          <input name="tracking" placeholder="Optional" className="rounded-lg px-3 py-2 text-sm outline-none" style={input} />
                        </div>
                        <div className="flex min-w-[10rem] flex-[1.4] flex-col gap-1">
                          <label style={label}>Tracking link</label>
                          <input name="tracking_url" type="url" placeholder="https:// (optional)" className="rounded-lg px-3 py-2 text-sm outline-none" style={input} />
                        </div>
                        <button
                          type="submit"
                          className="rounded-full px-5 py-2.5 text-[0.62rem] uppercase tracking-[0.18em]"
                          style={{ background: TEXT, color: BG }}
                        >
                          Mark shipped{emailConfigured ? " + email customer" : ""}
                        </button>
                      </form>
                      <ResendButton sessionId={o.id} sub={SUB} line={LINE} />
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
        {!stripeConfigured && (
          <p className="mt-6 rounded-xl px-4 py-3 text-sm" style={{ border: `1px solid ${LINE}`, color: SUB }}>
            STRIPE_SECRET_KEY is not set — payment-pending orders can&rsquo;t be checked, and no new
            Stripe checkouts can be created. Existing orders from the database above still show.
          </p>
        )}
        {!ordersConfigured() && (
          <p className="mt-6 rounded-xl px-4 py-3 text-sm" style={{ border: `1px solid ${LINE}`, color: SUB }}>
            The orders database isn&rsquo;t configured — no orders can be shown. Set{" "}
            <span style={{ color: TEXT }}>DATABASE_URL</span> to fix this.
          </p>
        )}

        <p className="mt-10 text-center text-xs" style={{ color: SUB }}>
          Orders live in the MATNESS database, synced from Stripe the moment payment clears.
          Refunds &amp; disputes are handled in the{" "}
          <a href={`${stripeBase}/payments`} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: accentOnDark }}>
            Stripe Dashboard ↗
          </a>
        </p>
      </div>
    </main>
  );
}

function ResendButton({ sessionId, sub, line }: { sessionId: string; sub: string; line: string }) {
  return (
    <form method="POST" action="/api/admin/resend-confirmation">
      <input type="hidden" name="session_id" value={sessionId} />
      <button type="submit" className="rounded-full px-4 py-2.5 text-[0.62rem] uppercase tracking-[0.18em]" style={{ border: `1px solid ${line}`, color: sub }}>
        Re-send confirmation
      </button>
    </form>
  );
}
