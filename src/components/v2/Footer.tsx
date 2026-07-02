"use client";

import Image from "next/image";
import { site, WHATSAPP_NUMBER } from "@/lib/site";
import { TEXT, SUB, BRASS, LINE, COLOURS } from "./theme";

const FOOT = "#100B06"; // deepest ground

export default function V2Footer() {
  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi MATNESS! I'd like a quote for custom leather mats. My vehicle is: ")}`;
  const mono = { fontFamily: "var(--v2-mono)" };
  const brassLink = { "--brass": BRASS } as React.CSSProperties;
  const cols: { h: string; links: string[] }[] = [
    { h: "Shop", links: ["Build & Buy", "Colourways", "Trunk Mats", "Gift Cards"] },
    { h: "Atelier", links: ["Our Story", "The Founder", "Craftsmanship", "Certifications"] },
    { h: "Support", links: ["Fitment & FAQ", "Delivery", "Warranty", "Contact"] },
  ];

  return (
    <footer style={{ background: FOOT, color: "rgba(239,231,216,.75)" }}>
      <div className="flex h-2 w-full">{COLOURS.map((c) => <span key={c.code} className="flex-1" style={{ background: c.hex }} />)}</div>

      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-11 w-auto" />
            <p className="mt-3 text-[0.7rem] uppercase tracking-[0.25em]" style={{ ...mono, color: BRASS }}>Luxurious Inside Out</p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed">
              Bespoke dual-layer leather car mats — laser-measured to your exact
              vehicle and hand-stitched to order, delivered worldwide.
            </p>
            <div className="mt-6 flex items-center gap-4">
              <span className="relative h-12 w-12 opacity-90"><Image src="/cert-iso.png" alt="ISO 9001:2015" fill sizes="48px" className="object-contain" /></span>
              <span className="relative h-12 w-12 opacity-90"><Image src="/cert-oeko.png" alt="OEKO-TEX certified" fill sizes="48px" className="object-contain" /></span>
            </div>
          </div>

          {cols.map((c) => (
            <div key={c.h}>
              <h3 className="text-[0.7rem] uppercase tracking-[0.22em]" style={{ ...mono, color: TEXT }}>{c.h}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {c.links.map((l) => <li key={l}><span className="cursor-pointer transition-colors hover:text-[var(--brass)]" style={brassLink}>{l}</span></li>)}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-6 border-t pt-8 sm:grid-cols-[1fr_auto] sm:items-center" style={{ borderColor: LINE }}>
          <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <a href={`tel:${site.phoneDisplay.replace(/\s/g, "")}`} className="hover:text-[var(--brass)]" style={brassLink}>{site.phoneDisplay}</a>
            <a href={`mailto:${site.email}`} className="hover:text-[var(--brass)]" style={brassLink}>{site.email}</a>
            <a href={site.socials.instagram.url} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--brass)]" style={brassLink}>Instagram</a>
            <a href={site.socials.facebook.url} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--brass)]" style={brassLink}>Facebook</a>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--brass)]" style={brassLink}>WhatsApp</a>
          </div>
          <a href="#configurator" className="inline-flex min-h-[48px] items-center justify-center rounded-full px-7 text-[0.75rem] uppercase tracking-[0.15em]" style={{ ...mono, background: TEXT, color: FOOT }}>
            Build &amp; Buy →
          </a>
        </div>

        <div className="mt-10 flex flex-col gap-2 text-[0.7rem]" style={{ ...mono, color: SUB }}>
          <p>Designed in Singapore · Delivered worldwide</p>
          <p>Vehicle marques shown for fitment reference only; MATNESS is not affiliated with or endorsed by these manufacturers.</p>
          <p>© {site.name}. All rights reserved · Bespoke dual-layer leather car mats.</p>
        </div>
      </div>
    </footer>
  );
}
