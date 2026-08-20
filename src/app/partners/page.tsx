import type { Metadata } from "next";
import Image from "next/image";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { site, partnerProgram as pp, WHATSAPP_NUMBER } from "@/lib/site";
import CinematicBackdrop from "@/components/v2/CinematicBackdrop";
import V2Footer from "@/components/v2/Footer";
import { BG, BG2, SURFACE, SURFACE2, TEXT, SUB, BRASS, DATUM, LINE } from "@/components/v2/theme";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Founding Partner Program — Become a MATNESS Dealer | MATNESS",
  description:
    "Partner with MATNESS on bespoke dual-layer leather car mats. Four dealer tiers from Authorized to Elite — official dealer pricing, marketing support, no stock burden. Apply on WhatsApp.",
  alternates: { canonical: "/partners" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: `${site.url}/partners`,
    siteName: site.name,
    title: "Founding Partner Program — Become a MATNESS Dealer",
    description:
      "Selected automotive businesses partner with MATNESS on bespoke leather car mats. Dealer pricing, marketing support, no stock burden.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: site.name }],
  },
};

const mono = { fontFamily: "var(--v2-mono)" } as const;

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[0.7rem] uppercase tracking-[0.3em]" style={{ ...mono, color: BRASS }}>
      {children}
    </p>
  );
}

function Rule() {
  return <span className="mt-4 block h-px w-12" style={{ background: DATUM }} aria-hidden="true" />;
}

function CheckMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true" className="mt-[3px] block shrink-0">
      <circle cx="9" cy="9" r="8" fill="none" stroke={BRASS} strokeWidth="1" />
      <path d="M5 9.3l2.8 2.7L13 6.7" fill="none" stroke={BRASS} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function PartnersPage() {
  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(pp.ctaMessage)}`;
  // Deliberately no mailto: site.emailReachable is false (see site.ts) — a
  // partner enquiry sent to a bouncing address is a lost dealer.
  const tel = `tel:${site.phoneDisplay.replace(/\s/g, "")}`;
  const monoFam = body.style.fontFamily;

  return (
    <div
      style={{
        "--v2-display": display.style.fontFamily,
        "--v2-body": body.style.fontFamily,
        "--v2-mono": monoFam,
        fontFamily: "var(--v2-body)",
        background: "transparent",
        color: TEXT,
      } as React.CSSProperties}
    >
      <CinematicBackdrop />

      <header
        id="top"
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{ background: "rgba(20,16,9,0.7)", borderColor: LINE }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="/" className="flex items-center" aria-label="MATNESS home">
            <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-9 w-auto sm:h-10" priority />
          </a>
          <nav
            className="hidden gap-7 text-[0.68rem] uppercase tracking-[0.2em] md:flex"
            style={{ ...mono, color: SUB }}
          >
            <a href="#why">Why Partner</a>
            <a href="#tiers">Tiers</a>
            <a href="#incentives">Incentives</a>
            <a href="/#configurator">The Product</a>
          </nav>
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center rounded-full px-4 py-2.5 text-[0.68rem] uppercase tracking-[0.15em]"
            style={{ ...mono, background: TEXT, color: BG }}
          >
            {pp.cta}
          </a>
        </div>
      </header>

      <main className="relative">
        {/* --- Hero ------------------------------------------------------- */}
        {/* The CinematicBackdrop film shows through here, so the hero carries
         * its own scrim — the frame under any given scroll position is not
         * guaranteed to be dark enough for cream text on its own. */}
        <section
          className="px-5 pb-16 pt-20 sm:px-8 sm:pb-24 sm:pt-28"
          style={{
            background:
              "radial-gradient(120% 90% at 50% 40%, rgba(20,16,9,0.88) 0%, rgba(20,16,9,0.7) 55%, rgba(20,16,9,0.35) 100%)",
          }}
        >
          <div className="mx-auto max-w-3xl text-center">
            <Eyebrow>{pp.eyebrow}</Eyebrow>
            <span className="mx-auto mt-4 block h-px w-12" style={{ background: DATUM }} aria-hidden="true" />
            <h1
              className="mt-5 leading-[1.03]"
              style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(2.4rem, 6vw, 4.2rem)" }}
            >
              {pp.headline}
            </h1>
            <p className="mt-6 text-base leading-relaxed sm:text-lg" style={{ color: SUB }}>
              {pp.intro}
            </p>
            <p className="mt-4 text-base leading-relaxed sm:text-lg" style={{ color: SUB }}>
              {pp.intro2}
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full px-8 text-[0.75rem] uppercase tracking-[0.15em] sm:w-auto"
                style={{ ...mono, background: TEXT, color: BG }}
              >
                {pp.cta} &rarr;
              </a>
              <a
                href="#tiers"
                className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full px-8 text-[0.75rem] uppercase tracking-[0.15em] sm:w-auto"
                style={{ ...mono, border: `1px solid ${LINE}`, color: TEXT }}
              >
                See the tiers
              </a>
            </div>
            <p className="mt-5 text-[0.72rem] uppercase tracking-[0.2em]" style={{ ...mono, color: SUB }}>
              {site.productLine} &middot; {site.tagline}
            </p>
          </div>
        </section>

        {/* --- Why partner ------------------------------------------------ */}
        <section
          id="why"
          className="px-5 py-20 sm:px-8 sm:py-28"
          style={{ background: "rgba(18,14,8,0.9)", backdropFilter: "blur(6px)", borderTop: `1px solid ${LINE}` }}
        >
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <Eyebrow>{pp.why.eyebrow}</Eyebrow>
              <Rule />
              <h2
                className="mt-5 leading-[1.05]"
                style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(1.9rem, 4.4vw, 3rem)" }}
              >
                {pp.why.title}
              </h2>
            </div>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pp.why.points.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 rounded-2xl px-5 py-5 text-sm leading-snug"
                  style={{ border: `1px solid ${LINE}`, background: SURFACE, color: TEXT }}
                >
                  <CheckMark />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* --- Tiers ------------------------------------------------------ */}
        <section id="tiers" className="px-5 py-20 sm:px-8 sm:py-28" style={{ borderTop: `1px solid ${LINE}` }}>
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <Eyebrow>{pp.tiers.eyebrow}</Eyebrow>
              <span className="mx-auto mt-4 block h-px w-12" style={{ background: DATUM }} aria-hidden="true" />
              <h2
                className="mt-5 leading-[1.05]"
                style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(1.9rem, 4.4vw, 3rem)" }}
              >
                {pp.tiers.title}
              </h2>
              <p className="mt-5 text-base leading-relaxed" style={{ color: SUB }}>
                {pp.tiers.sub}
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
              {pp.tiers.rows.map((tier, i) => {
                const isTop = i === pp.tiers.rows.length - 1;
                return (
                  <div
                    key={tier.name}
                    className="flex flex-col overflow-hidden rounded-2xl"
                    style={{
                      border: `1px solid ${isTop ? `${BRASS}66` : LINE}`,
                      background: isTop ? SURFACE2 : SURFACE,
                    }}
                  >
                    <div className="px-5 py-5" style={{ background: BG2, borderBottom: `1px solid ${isTop ? `${BRASS}40` : LINE}` }}>
                      <p className="text-[0.62rem] uppercase tracking-[0.24em]" style={{ ...mono, color: isTop ? BRASS : SUB }}>
                        Tier {i + 1}
                      </p>
                      <h3 className="mt-2 text-xl leading-tight" style={{ fontFamily: "var(--v2-display)", color: TEXT }}>
                        {tier.name}
                      </h3>
                      <p className="mt-3 text-[0.78rem] leading-snug" style={{ ...mono, color: isTop ? TEXT : SUB }}>
                        {tier.requirement}
                      </p>
                    </div>
                    <ul className="flex flex-1 flex-col gap-3 px-5 py-5">
                      {tier.benefits.map((b) => (
                        <li key={b} className="flex items-start gap-2.5 text-sm leading-snug" style={{ color: TEXT }}>
                          <CheckMark />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            {/* Review policy sits with the tiers — it governs them. */}
            <div
              className="mt-8 rounded-2xl px-6 py-7 sm:px-8"
              style={{ border: `1px solid ${LINE}`, background: "rgba(255,255,255,0.02)" }}
            >
              <Eyebrow>{pp.review.eyebrow}</Eyebrow>
              <h3 className="mt-3 text-lg" style={{ fontFamily: "var(--v2-display)", color: TEXT }}>
                {pp.review.title}
              </h3>
              <div className="mt-3 space-y-3">
                {pp.review.paragraphs.map((p) => (
                  <p key={p} className="max-w-3xl text-sm leading-relaxed" style={{ color: SUB }}>
                    {p}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* --- Incentives ------------------------------------------------- */}
        <section
          id="incentives"
          className="px-5 py-20 sm:px-8 sm:py-28"
          style={{ background: "rgba(18,14,8,0.9)", backdropFilter: "blur(6px)", borderTop: `1px solid ${LINE}` }}
        >
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
            <div>
              <Eyebrow>{pp.incentives.eyebrow}</Eyebrow>
              <Rule />
              <h2
                className="mt-5 leading-[1.1]"
                style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(1.7rem, 3.6vw, 2.5rem)" }}
              >
                {pp.incentives.title}
              </h2>
              <p className="mt-6 text-[0.78rem] leading-relaxed" style={{ ...mono, color: SUB }}>
                {pp.incentives.note}
              </p>
            </div>
            <ul className="grid gap-3 self-start">
              {pp.incentives.items.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 rounded-xl px-5 py-4 text-sm"
                  style={{ border: `1px solid ${LINE}`, background: SURFACE, color: TEXT }}
                >
                  <CheckMark />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* --- Dealer dashboard (announced, not yet built) ----------------- */}
        <section className="px-5 py-20 sm:px-8 sm:py-28" style={{ borderTop: `1px solid ${LINE}` }}>
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <Eyebrow>{pp.dashboard.eyebrow}</Eyebrow>
              <Rule />
              <h2
                className="mt-5 leading-[1.05]"
                style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(1.9rem, 4.4vw, 3rem)" }}
              >
                {pp.dashboard.title}
              </h2>
              <p className="mt-5 text-base leading-relaxed" style={{ color: SUB }}>
                {pp.dashboard.sub}
              </p>
            </div>
            <ul className="mt-10 flex flex-wrap gap-2.5">
              {pp.dashboard.items.map((item) => (
                <li
                  key={item}
                  className="rounded-full px-4 py-2 text-[0.72rem] uppercase tracking-[0.14em]"
                  style={{ ...mono, border: `1px solid ${LINE}`, background: "rgba(255,255,255,0.03)", color: TEXT }}
                >
                  {item}
                </li>
              ))}
            </ul>
            {pp.dashboard.live ? (
              <a
                href="/partners/dashboard"
                className="mt-8 inline-flex min-h-[48px] items-center justify-center rounded-full px-7 text-[0.72rem] uppercase tracking-[0.15em]"
                style={{ ...mono, border: `1px solid ${LINE}`, color: TEXT }}
              >
                Partner sign in &rarr;
              </a>
            ) : (
              <p className="mt-7 text-[0.72rem] uppercase tracking-[0.18em]" style={{ ...mono, color: BRASS }}>
                Portal access is issued to partners on approval
              </p>
            )}
          </div>
        </section>

        {/* --- Contact / CTA ---------------------------------------------- */}
        <section
          className="px-5 py-20 sm:px-8 sm:py-28"
          style={{ background: "rgba(18,14,8,0.9)", backdropFilter: "blur(6px)", borderTop: `1px solid ${LINE}` }}
        >
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow>{pp.contact.eyebrow}</Eyebrow>
            <span className="mx-auto mt-4 block h-px w-12" style={{ background: DATUM }} aria-hidden="true" />
            <h2
              className="mt-5 leading-[1.05]"
              style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(1.9rem, 4.4vw, 3rem)" }}
            >
              Speak with the founder
            </h2>
            <p className="mt-5 text-base leading-relaxed" style={{ color: SUB }}>
              {pp.contact.name} &middot; {pp.contact.role} of {site.name}
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full px-8 text-[0.75rem] uppercase tracking-[0.15em] sm:w-auto"
                style={{ ...mono, background: TEXT, color: BG }}
              >
                WhatsApp {site.phoneDisplay}
              </a>
              <a
                href={tel}
                className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full px-8 text-[0.75rem] uppercase tracking-[0.15em] sm:w-auto"
                style={{ ...mono, border: `1px solid ${LINE}`, color: TEXT }}
              >
                Call {site.phoneDisplay}
              </a>
            </div>
            <a
              href={site.socials.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-block text-[0.72rem] uppercase tracking-[0.18em]"
              style={{ ...mono, color: SUB }}
            >
              {site.socials.instagram.handle}
            </a>
          </div>
        </section>

        <V2Footer base="/" />
      </main>
    </div>
  );
}
