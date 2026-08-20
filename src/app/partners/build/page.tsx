import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Image from "next/image";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { auth } from "@/lib/auth/server";
import {
  discountBpsForTier,
  getActiveDealerForUser,
  getDealerForUser,
  listTierPricing,
} from "@/lib/dealers";
import { SwatchProvider } from "@/components/v2/SwatchProvider";
import ProConfigurator from "@/components/v2/ProConfigurator";
import Cart from "@/components/Cart";
import { BG, TEXT, SUB, BRASS, LINE } from "@/components/v2/theme";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Partner Order Sheet — MATNESS",
  // Never index a page that renders confidential partnership pricing.
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

/* The dealer configurator lives on its own route rather than switching the
 * public /#configurator into dealer mode. Same engine, but one page that can
 * render either retail or partner pricing is one bug away from showing dealer
 * terms to retail traffic — and that bug would be invisible in testing. */
export default async function PartnerBuild() {
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user) redirect("/account/login?next=/partners/build");

  const dealer = await getActiveDealerForUser(user.id);
  if (!dealer) {
    // Either not a dealer at all, or pending/suspended. The dashboard already
    // explains both cases properly, so send them there rather than duplicating.
    redirect("/partners/dashboard");
  }

  const [discountBps, pricing] = await Promise.all([
    discountBpsForTier(dealer.tier),
    listTierPricing(),
  ]);
  const label = pricing.find((p) => p.tier === dealer.tier)?.label ?? dealer.tier;

  const monoFam = body.style.fontFamily;

  return (
    <div
      style={{
        "--v2-display": display.style.fontFamily,
        "--v2-body": body.style.fontFamily,
        "--v2-mono": monoFam,
        fontFamily: "var(--v2-body)",
        background: BG,
        color: TEXT,
        minHeight: "100svh",
      } as React.CSSProperties}
    >
      <SwatchProvider>
        <header
          className="sticky top-0 z-40 border-b backdrop-blur-md"
          style={{ background: "rgba(20,16,9,0.7)", borderColor: LINE }}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
            <a href="/partners/dashboard" className="flex items-center" aria-label="Partner dashboard">
              <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-9 w-auto sm:h-10" priority />
            </a>
            <span
              className="hidden text-[0.64rem] uppercase tracking-[0.2em] sm:inline"
              style={{ fontFamily: monoFam, color: BRASS }}
            >
              {dealer.business_name} · {label}
            </span>
            <div className="flex items-center gap-3">
              <a
                href="/partners/dashboard"
                className="text-[0.64rem] uppercase tracking-[0.16em]"
                style={{ fontFamily: monoFam, color: SUB }}
              >
                Dashboard
              </a>
              <Cart />
            </div>
          </div>
        </header>

        <main>
          {/* Only claim partner pricing when a discount is genuinely applied.
            * discountBpsForTier returns 0 while a tier's terms are unconfirmed,
            * and a badge saying "Gold Partner pricing applied" over list prices
            * would be a lie the partner could check. */}
          <ProConfigurator
            discountBps={discountBps}
            dealerLabel={discountBps > 0 ? label : undefined}
          />

          <p
            className="mx-auto max-w-6xl px-5 py-10 text-[0.72rem] leading-relaxed sm:px-8"
            style={{ fontFamily: monoFam, color: SUB }}
          >
            {discountBps > 0 ? (
              <>
                Prices shown are your {label} partnership prices and are confidential.
              </>
            ) : (
              <>
                Your {label} terms are still being finalised, so prices shown are standard list
                prices. Order now if you wish — we will confirm your partnership pricing with you
                directly.
              </>
            )}{" "}
            Retail promotion codes do not apply to partner orders. Every order placed here is
            attributed to {dealer.business_name} and counts toward your six-month tier review.
          </p>
        </main>
      </SwatchProvider>
    </div>
  );
}
