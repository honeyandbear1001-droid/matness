"use client";

import Image from "next/image";
import { site, WHATSAPP_NUMBER } from "@/lib/site";
import { TEXT, SUB, BRASS, LINE, COLOURS } from "./theme";

const FOOT = "#100B06"; // deepest ground

/* Self-contained payment badges (no external images). The MYR checkout offers
 * card + local rails via Stripe — card brands + FPX + GrabPay. */
const PAYMENTS = ["Visa", "Mastercard", "Amex", "FPX", "GrabPay"];

/* `base` prefixes the on-page anchors so the footer also works on routes
 * other than "/" (e.g. /partners), where a bare "#configurator" is dead. */
export default function V2Footer({ base = "" }: { base?: string } = {}) {
  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi MATNESS! I'd like a quote for custom leather mats. My vehicle is: ")}`;
  const tel = `tel:${site.phoneDisplay.replace(/\s/g, "")}`;
  const mailto = `mailto:${site.email}`;
  const mono = { fontFamily: "var(--v2-mono)" };
  const brassLink = { "--brass": BRASS } as React.CSSProperties;
  const linkCls = "cursor-pointer transition-colors hover:text-[var(--brass)]";

  // Every entry points to a real on-page section, route or contact channel —
  // no dead links.
  const siteLinks: { label: string; href: string; external?: boolean }[] = [
    { label: "Home", href: `${base}#top` },
    { label: "Build & Buy", href: `${base}#configurator` },
    { label: "The Cars", href: `${base}#lookbook` },
    { label: "Total Coverage", href: `${base}#coverage` },
    { label: "Our Atelier", href: `${base}#atelier` },
    { label: "How to Install", href: `${base}#install` },
    { label: "What's Included", href: `${base}#included` },
    { label: "FAQ", href: `${base}#faq` },
    { label: "Become a Dealer", href: "/partners" },
    { label: "Contact Us", href: wa, external: true },
  ];

  // Policy links point to the FAQ, which documents shipping, returns and
  // warranty today. TODO(client): promote these to dedicated policy pages.
  const policies: { label: string; href: string }[] = [
    { label: "Warranty & Returns", href: `${base}#faq` },
    { label: "Shipping", href: `${base}#faq` },
    { label: "FAQ", href: `${base}#faq` },
  ];

  return (
    <footer style={{ background: FOOT, color: "rgba(239,231,216,.75)" }}>
      <div className="flex h-2 w-full">{COLOURS.map((c) => <span key={c.code} className="flex-1" style={{ background: c.hex }} />)}</div>

      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid gap-x-10 gap-y-12 md:grid-cols-[1.5fr_1fr_1.2fr_1fr]">
          {/* Brand */}
          <div>
            <a href={`${base}#top`} aria-label="MATNESS home" className="inline-block">
              <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-11 w-auto" />
            </a>
            <p className="mt-3 text-[0.7rem] uppercase tracking-[0.25em]" style={{ ...mono, color: BRASS }}>Luxurious Inside Out</p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed">
              Premium bespoke dual-layer leather car mats, crafted to order for
              your exact vehicle.
            </p>
            <div className="mt-6 flex items-center gap-4">
              <span className="relative h-12 w-12 opacity-90"><Image src="/cert-iso.png" alt="ISO 9001:2015" fill sizes="48px" className="object-contain" /></span>
              <span className="relative h-12 w-12 opacity-90"><Image src="/cert-oeko.png" alt="OEKO-TEX certified" fill sizes="48px" className="object-contain" /></span>
            </div>
          </div>

          {/* Site links */}
          <div>
            <h3 className="text-[0.7rem] uppercase tracking-[0.22em]" style={{ ...mono, color: TEXT }}>Site Links</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {siteLinks.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={linkCls}
                    style={brassLink}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* HQ + hours */}
          <div>
            <h3 className="text-[0.7rem] uppercase tracking-[0.22em]" style={{ ...mono, color: TEXT }}>MATNESS HQ</h3>
            <address className="mt-4 text-sm not-italic leading-relaxed" style={{ color: SUB }}>
              {site.company.entity}<br />
              {site.company.addressLines.map((line) => <span key={line}>{line}<br /></span>)}
              <span className="text-[0.72rem]">Reg. No. {site.company.regNo}</span>
            </address>

            <h3 className="mt-7 text-[0.7rem] uppercase tracking-[0.22em]" style={{ ...mono, color: TEXT }}>Business Hours</h3>
            <ul className="mt-3 space-y-1 text-sm" style={{ color: SUB }}>
              {site.hours.map((h) => (
                <li key={h.days} className="flex flex-col sm:flex-row sm:justify-between sm:gap-3">
                  <span>{h.days}</span>
                  <span style={{ color: TEXT }}>{h.time}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect */}
          <div>
            <h3 className="text-[0.7rem] uppercase tracking-[0.22em]" style={{ ...mono, color: TEXT }}>Connect With Us</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><a href={wa} target="_blank" rel="noopener noreferrer" className={linkCls} style={brassLink}>WhatsApp · {site.phoneDisplay}</a></li>
              <li><a href={tel} className={linkCls} style={brassLink}>Call {site.phoneDisplay}</a></li>
              {site.emailReachable && (
                <li><a href={mailto} className={linkCls} style={brassLink}>{site.email}</a></li>
              )}
              <li><a href={site.socials.instagram.url} target="_blank" rel="noopener noreferrer" className={linkCls} style={brassLink}>Instagram</a></li>
              <li><a href={site.socials.facebook.url} target="_blank" rel="noopener noreferrer" className={linkCls} style={brassLink}>Facebook</a></li>
            </ul>
            <a href={`${base}#configurator`} className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-full px-7 text-[0.75rem] uppercase tracking-[0.15em]" style={{ ...mono, background: TEXT, color: FOOT }}>
              Build &amp; Buy →
            </a>
          </div>
        </div>

        {/* Payments */}
        <div className="mt-12 flex flex-wrap items-center gap-2.5 border-t pt-8" style={{ borderColor: LINE }}>
          <span className="mr-2 text-[0.66rem] uppercase tracking-[0.2em]" style={{ ...mono, color: SUB }}>Secure Payments</span>
          {PAYMENTS.map((p) => (
            <span
              key={p}
              className="rounded-md px-2.5 py-1 text-[0.7rem] font-medium tracking-wide"
              style={{ border: `1px solid ${LINE}`, color: TEXT, background: "rgba(255,255,255,0.03)" }}
            >
              {p}
            </span>
          ))}
        </div>

        {/* Legal / bottom bar */}
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[0.78rem]">
            {policies.map((p) => (
              <a key={p.label} href={p.href} className={linkCls} style={brassLink}>{p.label}</a>
            ))}
          </div>
          <p className="text-[0.7rem]" style={{ ...mono, color: SUB }}>
            © {new Date().getFullYear()} {site.name} · {site.company.entity}
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-2 text-[0.7rem]" style={{ ...mono, color: SUB }}>
          <p>Designed in Singapore · delivered worldwide. Available across Malaysia, Singapore & Brunei, Thailand & Hong Kong.</p>
          <p>Vehicle marques shown for fitment reference only; MATNESS is not affiliated with or endorsed by these manufacturers.</p>
        </div>
      </div>
    </footer>
  );
}
