import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Image from "next/image";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { ADMIN_COOKIE, verifySessionValue } from "@/lib/adminAuth";
import {
  dealersConfigured,
  listDealersForAdmin,
  listTierPricing,
  ROLLING_WINDOW_DAYS,
  type DealerTier,
} from "@/lib/dealers";
import { BG, SURFACE, TEXT, SUB, BRASS, DATUM, LINE } from "@/components/v2/theme";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Dealers — MATNESS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const TIERS: DealerTier[] = ["authorized", "silver", "gold", "elite"];
const STATUSES = ["pending", "active", "suspended"] as const;

function date(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function AdminDealers({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; updated?: string; error?: string }>;
}) {
  const jar = await cookies();
  if (!verifySessionValue(jar.get(ADMIN_COOKIE)?.value)) redirect("/admin/login");
  const flash = await searchParams;

  const configured = dealersConfigured();
  const dealers = configured ? await listDealersForAdmin() : [];
  const pricing = configured ? await listTierPricing() : [];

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
  const input = {
    background: BG,
    border: `1px solid ${LINE}`,
    color: TEXT,
    borderRadius: "0.6rem",
    padding: "0.6rem 0.75rem",
    fontSize: "0.85rem",
    width: "100%",
  } as React.CSSProperties;

  return (
    <main className="min-h-[100svh] px-4 pb-24 pt-8 sm:px-8" style={root}>
      <div className="mx-auto w-full max-w-3xl">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Image src="/logo.png" alt="MATNESS" width={160} height={58} className="h-7 w-auto" priority />
            <span style={{ ...label, color: BRASS }}>Dealers · Founding Partners</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/admin"
              className="rounded-full px-4 py-2 text-[0.62rem] uppercase tracking-[0.2em]"
              style={{ border: `1px solid ${LINE}`, color: SUB }}
            >
              Orders
            </a>
            <form method="POST" action="/api/admin/logout">
              <button
                type="submit"
                className="rounded-full px-4 py-2 text-[0.62rem] uppercase tracking-[0.2em]"
                style={{ border: `1px solid ${LINE}`, color: SUB }}
              >
                Log out
              </button>
            </form>
          </div>
        </header>

        {!configured && (
          <p
            className="mt-6 rounded-xl px-4 py-3 text-sm"
            style={{ border: `1px solid ${DATUM}66`, color: TEXT }}
          >
            DATABASE_URL isn&apos;t set, so dealer records can&apos;t be read or written.
            Set it in the environment, then run <code>neon/dealers.sql</code> once.
          </p>
        )}

        {configured && pricing.some((p) => !p.confirmed) && (
          <div
            className="mt-6 rounded-xl px-4 py-3 text-sm leading-relaxed"
            style={{ border: `1px solid ${DATUM}66`, color: TEXT }}
          >
            <strong>Dealer discounts are not confirmed yet.</strong> The percentages below are
            placeholders, so <strong>no discount is being applied</strong> — every partner is
            currently billed at list price, however their tier is set. Confirm the real terms with
            Jessie, then run:
            <br />
            <code style={{ color: BRASS }}>
              update public.dealer_tier_pricing set discount_bps = &lt;bps&gt;, confirmed = true where tier = &apos;gold&apos;;
            </code>
          </div>
        )}

        {flash.error && (
          <p
            className="mt-6 rounded-xl px-4 py-3 text-sm"
            style={{ border: `1px solid ${DATUM}66`, color: TEXT }}
          >
            {flash.error}
          </p>
        )}
        {(flash.created || flash.updated) && (
          <p
            className="mt-6 rounded-xl px-4 py-3 text-sm"
            style={{ border: `1px solid ${BRASS}66`, color: TEXT }}
          >
            {flash.created ? "Dealer added." : "Dealer updated."}
          </p>
        )}

        {/* --- Tier reference ------------------------------------------- */}
        {pricing.length > 0 && (
          <section className="mt-9">
            <h2 style={{ ...label }}>Tier terms</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ color: SUB }}>
                    <th className="py-2 text-left font-normal" style={label}>Tier</th>
                    <th className="py-2 text-left font-normal" style={label}>Discount</th>
                    <th className="py-2 text-left font-normal" style={label}>Sets / 6 mo</th>
                    <th className="py-2 text-left font-normal" style={label}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pricing.map((p) => (
                    <tr key={p.tier} style={{ borderTop: `1px solid ${LINE}` }}>
                      <td className="py-2.5">{p.label}</td>
                      <td className="py-2.5" style={{ color: BRASS }}>
                        {(p.discount_bps / 100).toFixed(p.discount_bps % 100 ? 2 : 0)}%
                      </td>
                      <td className="py-2.5" style={{ color: SUB }}>{p.sets_required}</td>
                      <td className="py-2.5" style={{ color: p.confirmed ? BRASS : DATUM }}>
                        {p.confirmed ? "confirmed" : "placeholder · not applied"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[0.72rem] leading-relaxed" style={{ color: SUB }}>
              Discounts are confidential and read only by server code. To change them, update
              <code> public.dealer_tier_pricing</code> directly — they are deliberately not
              editable from a web form, because a discount is a commercial term rather than a
              setting. A tier only discounts once its <code>confirmed</code> flag is true.
            </p>
          </section>
        )}

        {/* --- Add a dealer ---------------------------------------------- */}
        <section className="mt-10">
          <h2 style={{ ...label }}>Add a dealer</h2>
          <p className="mt-2 text-[0.78rem] leading-relaxed" style={{ color: SUB }}>
            The partner needs a normal MATNESS account first ( /account/signup ). This attaches
            dealer terms to that account. New dealers start <strong>pending</strong> and pay list
            price until you set them active.
          </p>
          <form
            method="POST"
            action="/api/admin/dealers"
            className="mt-4 grid gap-3 rounded-2xl p-5 sm:grid-cols-2"
            style={{ background: SURFACE, border: `1px solid ${LINE}` }}
          >
            <input type="hidden" name="action" value="create" />
            <label className="grid gap-1.5">
              <span style={label}>Account email *</span>
              <input name="email" type="email" required style={input} placeholder="partner@example.com" />
            </label>
            <label className="grid gap-1.5">
              <span style={label}>Business name *</span>
              <input name="business_name" required style={input} placeholder="KL Auto Detailing" />
            </label>
            <label className="grid gap-1.5">
              <span style={label}>Contact name</span>
              <input name="contact_name" style={input} />
            </label>
            <label className="grid gap-1.5">
              <span style={label}>Contact phone</span>
              <input name="contact_phone" style={input} placeholder="+60 12-345 6789" />
            </label>
            <label className="grid gap-1.5 sm:col-span-2">
              <span style={label}>Notes</span>
              <input name="notes" style={input} placeholder="Referred by …" />
            </label>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="rounded-full px-6 py-2.5 text-[0.68rem] uppercase tracking-[0.16em]"
                style={{ background: TEXT, color: BG }}
              >
                Add dealer
              </button>
            </div>
          </form>
        </section>

        {/* --- Dealer list ------------------------------------------------ */}
        <section className="mt-12">
          <h2 style={{ ...label }}>
            Dealers ({dealers.length})
          </h2>

          {dealers.length === 0 && configured && (
            <p className="mt-4 text-sm" style={{ color: SUB }}>
              No dealers yet. Add the first Founding Partner above.
            </p>
          )}

          <div className="mt-4 grid gap-4">
            {dealers.map((d) => {
              const tierTerms = pricing.find((p) => p.tier === d.tier);
              const reviewOverdue = new Date(d.tier_review_due_at).getTime() < Date.now();
              return (
                <article
                  key={d.id}
                  className="rounded-2xl p-5"
                  style={{ background: SURFACE, border: `1px solid ${LINE}` }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg" style={serif}>{d.business_name}</h3>
                      <p className="mt-1 text-[0.8rem]" style={{ color: SUB }}>
                        {d.email ?? "account removed"}
                        {d.contact_name ? ` · ${d.contact_name}` : ""}
                        {d.contact_phone ? ` · ${d.contact_phone}` : ""}
                      </p>
                    </div>
                    <span
                      className="rounded-full px-3 py-1 text-[0.6rem] uppercase tracking-[0.18em]"
                      style={{
                        border: `1px solid ${d.status === "active" ? `${BRASS}88` : LINE}`,
                        color: d.status === "active" ? BRASS : SUB,
                      }}
                    >
                      {d.status}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
                    <span>
                      <span style={label}>Sets / {ROLLING_WINDOW_DAYS}d</span>
                      <br />
                      <strong>{d.sets_180d}</strong>
                      {tierTerms ? (
                        <span style={{ color: SUB }}> / {tierTerms.sets_required} required</span>
                      ) : null}
                    </span>
                    <span>
                      <span style={label}>Lifetime sets</span>
                      <br />
                      <strong>{d.lifetime_sets}</strong>
                    </span>
                    <span>
                      <span style={label}>Review due</span>
                      <br />
                      <span style={{ color: reviewOverdue ? DATUM : TEXT }}>
                        {date(d.tier_review_due_at)}
                        {reviewOverdue ? " · due" : ""}
                      </span>
                    </span>
                  </div>

                  {d.notes && (
                    <p className="mt-3 text-[0.78rem]" style={{ color: SUB }}>{d.notes}</p>
                  )}

                  <div className="mt-5 flex flex-wrap items-end gap-3">
                    <form method="POST" action="/api/admin/dealers" className="flex items-end gap-2">
                      <input type="hidden" name="action" value="set_tier" />
                      <input type="hidden" name="id" value={d.id} />
                      <label className="grid gap-1.5">
                        <span style={label}>Tier</span>
                        <select name="tier" defaultValue={d.tier} style={{ ...input, width: "auto" }}>
                          {TIERS.map((t) => (
                            <option key={t} value={t}>
                              {pricing.find((p) => p.tier === t)?.label ?? t}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="submit"
                        className="rounded-full px-4 py-2.5 text-[0.62rem] uppercase tracking-[0.16em]"
                        style={{ border: `1px solid ${LINE}`, color: TEXT }}
                      >
                        Assign
                      </button>
                    </form>

                    <form method="POST" action="/api/admin/dealers" className="flex items-end gap-2">
                      <input type="hidden" name="action" value="set_status" />
                      <input type="hidden" name="id" value={d.id} />
                      <label className="grid gap-1.5">
                        <span style={label}>Status</span>
                        <select name="status" defaultValue={d.status} style={{ ...input, width: "auto" }}>
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="submit"
                        className="rounded-full px-4 py-2.5 text-[0.62rem] uppercase tracking-[0.16em]"
                        style={{ border: `1px solid ${LINE}`, color: TEXT }}
                      >
                        Save
                      </button>
                    </form>
                  </div>

                  <p className="mt-4 text-[0.7rem]" style={{ color: SUB }}>
                    Tier assigned {date(d.tier_assigned_at)}. Assigning a tier restarts the
                    six-month review clock.
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
