"use client";

import { useEffect, useState } from "react";
import {
  BG,
  BG2,
  SURFACE,
  SURFACE2,
  TEXT,
  SUB,
  BRASS,
  DATUM,
  LINE,
  ONDARK,
  ONLIGHT,
} from "@/components/v2/theme";
import { useSwatch } from "@/components/v2/SwatchProvider";
import { faqs, finalCta, offer, WHATSAPP_NUMBER } from "@/lib/site";

/* Real starting figure fills the price FAQ to kill blind bounce. */
const PRICE_ANSWER =
  "Prices start from RM1259.\n\nEvery MATNESS set is made to order, so the final price depends on:\n• Vehicle model\n• Leather edition\n• Colour & stitching\n• Optional embroidery\n\nWe'll provide a personalised quotation on WhatsApp within minutes — with no obligation and no deposit required.";

/* All 11 FAQs, price first, with the RM899 starting figure filled in. */
const ROWS = (() => {
  const list = faqs.map((f) => ({ q: f.q, a: f.a as string }));
  const i = list.findIndex((f) => /cost|how much|price/i.test(f.q));
  if (i > 0) list.unshift(list.splice(i, 1)[0]);
  if (list[0]) list[0] = { ...list[0], a: PRICE_ANSWER };
  return list;
})();

const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: ROWS.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

/* Honest festive deadline — only surfaces when one is genuinely within reach. */
function nextFestive(now: Date): { name: string; orderBy: Date } | null {
  const FEST = [
    { name: "Deepavali", iso: "2026-11-08" },
    { name: "Christmas", iso: "2026-12-25" },
    { name: "Chinese New Year", iso: "2027-02-06" },
    { name: "Hari Raya", iso: "2027-03-10" },
  ];
  const BUFFER = 12; // 5–7 working days build + delivery + safety margin
  for (const f of FEST) {
    const d = new Date(f.iso + "T00:00:00");
    const orderBy = new Date(d.getTime() - BUFFER * 864e5);
    const days = (orderBy.getTime() - now.getTime()) / 864e5;
    if (days >= 0 && days <= 45) return { name: f.name, orderBy };
  }
  return null;
}

export default function FaqAccordion() {
  const { colour } = useSwatch();
  const [open, setOpen] = useState(0); // price open by default
  const [festive, setFestive] = useState<string | null>(null);

  useEffect(() => {
    const f = nextFestive(new Date());
    if (f) {
      const when = f.orderBy.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      setFestive(`Order by ${when} to receive before ${f.name}.`);
    }
  }, []);

  const msg = `${finalCta.message}\n\nLeather colour I'm considering: ${colour.name} (${colour.code}).`;
  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  const onCtaClick = () => {
    const w = window as unknown as { gtag?: (...args: unknown[]) => void };
    w.gtag?.("event", "whatsapp_click", { location: "faq_final_cta", colour: colour.name });
  };

  return (
    <section id="faq" className="px-5 py-20 sm:px-8 sm:py-28" style={{ background: "rgba(20,16,9,0.6)", backdropFilter: "blur(2px)", color: TEXT }}>
      <style>{`.faq-trigger:focus-visible{outline:2px solid ${BRASS};outline-offset:3px;border-radius:6px}`}</style>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_SCHEMA) }} />

      <div className="mx-auto max-w-3xl">
        {/* heading */}
        <p className="text-[0.7rem] uppercase tracking-[0.3em]" style={{ fontFamily: "var(--v2-mono)", color: BRASS }}>
          Objections, Answered
        </p>
        <h2 className="mt-4" style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(2.2rem,7vw,3.4rem)", lineHeight: 1.05 }}>
          Fitment &amp; FAQ
        </h2>

        {/* accordion */}
        <div className="mt-10" style={{ borderBottom: `1px solid ${LINE}` }}>
          {ROWS.map((row, i) => {
            const isOpen = open === i;
            return (
              <div key={row.q} style={{ borderTop: `1px solid ${LINE}` }}>
                <h3 className="m-0">
                  <button
                    type="button"
                    id={`faq-q-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-a-${i}`}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    className="faq-trigger flex w-full items-center gap-3 py-5 text-left"
                    style={{ background: "transparent", color: TEXT, minHeight: 44 }}
                  >
                    {/* Datum tick — marks the open row */}
                    <span aria-hidden className="flex w-3 shrink-0 justify-center" style={{ alignSelf: "stretch" }}>
                      <span
                        className="motion-reduce:transition-none transition-all duration-300"
                        style={{
                          width: 2,
                          borderRadius: 2,
                          background: DATUM,
                          opacity: isOpen ? 1 : 0,
                          transform: isOpen ? "scaleY(1)" : "scaleY(0.3)",
                          alignSelf: "stretch",
                        }}
                      />
                    </span>
                    <span className="flex-1 text-base font-semibold leading-snug sm:text-lg" style={{ color: isOpen ? TEXT : "inherit" }}>
                      {row.q}
                    </span>
                    {/* plus / minus indicator */}
                    <span
                      aria-hidden
                      className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                      style={{ background: SURFACE2, border: `1px solid ${LINE}` }}
                    >
                      <span style={{ position: "absolute", width: 11, height: 2, borderRadius: 2, background: BRASS }} />
                      <span
                        className="motion-reduce:transition-none transition-transform duration-300"
                        style={{ position: "absolute", width: 11, height: 2, borderRadius: 2, background: BRASS, transform: isOpen ? "rotate(0deg) scaleX(0)" : "rotate(90deg) scaleX(1)" }}
                      />
                    </span>
                  </button>
                </h3>

                {/* panel — answer stays in the DOM (crawlable), height/opacity transition */}
                <div
                  id={`faq-a-${i}`}
                  role="region"
                  aria-labelledby={`faq-q-${i}`}
                  className="motion-reduce:transition-none grid transition-all duration-300 ease-out"
                  style={{ gridTemplateRows: isOpen ? "1fr" : "0fr", opacity: isOpen ? 1 : 0 }}
                >
                  <div className="overflow-hidden">
                    <p className="whitespace-pre-line pb-6 pl-6 pr-9 text-[0.95rem] leading-relaxed sm:text-base" style={{ color: SUB }}>
                      {row.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ---- honest-urgency final CTA: closes the page spine ---- */}
        <div
          className="mt-16 rounded-[1.5rem] p-7 text-center sm:mt-20 sm:p-12"
          style={{ background: SURFACE, border: `1px solid ${LINE}`, boxShadow: "0 50px 110px -50px #000" }}
        >
          <p className="text-[0.7rem] uppercase tracking-[0.3em]" style={{ fontFamily: "var(--v2-mono)", color: BRASS }}>
            {finalCta.eyebrow}
          </p>
          <h2 className="mx-auto mt-4 max-w-xl" style={{ fontFamily: "var(--v2-display)", fontSize: "clamp(2rem,6vw,3rem)", lineHeight: 1.06 }}>
            {finalCta.headline}
          </h2>
          <p className="mx-auto mt-5 max-w-lg whitespace-pre-line text-[0.98rem] leading-relaxed sm:text-base" style={{ color: SUB }}>
            {finalCta.sub}
          </p>

          {/* truthful lead-time urgency, tied to the next festive deadline when active */}
          <div
            className="mx-auto mt-7 max-w-xl rounded-2xl px-5 py-4 text-left"
            style={{ background: BG2, border: `1px solid ${LINE}` }}
          >
            <p className="text-[0.72rem] uppercase tracking-[0.22em]" style={{ fontFamily: "var(--v2-mono)", color: DATUM }}>
              {festive ? "Festive Deadline" : "Made to Order"}
            </p>
            <p className="mt-2 text-[0.92rem] leading-relaxed sm:text-[0.98rem]" style={{ color: TEXT }}>
              {festive ? festive : offer.urgency}
            </p>
            {festive && (
              <p className="mt-1.5 text-[0.86rem] leading-relaxed" style={{ color: SUB }}>
                {offer.urgency}
              </p>
            )}
          </div>

          {/* Primary CTA → the configurator (buy). WhatsApp demoted to secondary. */}
          <a
            href="#configurator"
            data-cta="faq-build"
            className="faq-trigger mx-auto mt-8 flex w-full max-w-md items-center justify-center gap-3 rounded-full px-7 text-base font-semibold transition-transform hover:scale-[1.02] active:scale-100"
            style={{ minHeight: 56, background: colour.hex, color: colour.dark ? ONDARK : ONLIGHT }}
          >
            Get My Personalised Quote →
          </a>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onCtaClick}
            data-cta="faq-whatsapp"
            className="faq-trigger mx-auto mt-3 flex items-center justify-center gap-2 text-[0.8rem] font-semibold"
            style={{ color: SUB }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Z" />
            </svg>
            Get My Personalised Quote on WhatsApp
          </a>

          <p className="mt-4 text-[0.78rem] uppercase tracking-[0.18em]" style={{ fontFamily: "var(--v2-mono)", color: SUB }}>
            {finalCta.reassurance}
          </p>
        </div>
      </div>
    </section>
  );
}
