import type { Metadata } from "next";
import Image from "next/image";
import { Instrument_Serif, Hanken_Grotesk } from "next/font/google";
import { site, WHATSAPP_NUMBER } from "@/lib/site";
import { SwatchProvider } from "@/components/v2/SwatchProvider";
import CinematicBackdrop from "@/components/v2/CinematicBackdrop";
import V2Hero from "@/components/v2/Hero";
import HeroSlider from "@/components/v2/HeroSlider";
import ProblemSection from "@/components/v2/ProblemSection";
import LayerStack from "@/components/v2/LayerStack";
import ComparisonTable from "@/components/v2/ComparisonTable";
import ProConfigurator from "@/components/v2/ProConfigurator";
import ValueStack from "@/components/v2/ValueStack";
import GuaranteeSeal from "@/components/v2/GuaranteeSeal";
import SignatureLookbook from "@/components/v2/SignatureLookbook";
import ProcessStrip from "@/components/v2/ProcessStrip";
import InstallSteps from "@/components/v2/InstallSteps";
import Showcase from "@/components/v2/Showcase";
import FounderTrust from "@/components/v2/FounderTrust";
import FaqAccordion from "@/components/v2/FaqAccordion";
import V2Footer from "@/components/v2/Footer";
import StickyActionBar from "@/components/v2/StickyActionBar";
import WhatsAppFab from "@/components/v2/WhatsAppFab";
import MobileNav from "@/components/v2/MobileNav";
import Cart from "@/components/Cart";
import { BG, BG2, TEXT, SUB, BRASS } from "@/components/v2/theme";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });
// Two fonts only — serif (display) + one sans. Labels/eyebrows reuse the sans
// (uppercase + tracked) instead of a third monospace face, per the CEO.

export const metadata: Metadata = {
  title: "Bespoke Leather Car Mats, Cut to Your Exact Car | MATNESS",
  description:
    "Custom-fit dual-layer leather car mats — laser-measured to your make, model & year, hand-stitched to order. Eight leather colourways, ISO 9001 & OEKO-TEX certified. Build, price & buy online; FPX, GrabPay & card.",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website", url: site.url, siteName: site.name,
    title: "Bespoke Leather Car Mats, Cut to Your Exact Car | MATNESS",
    description: "Laser-measured, hand-stitched dual-layer leather mats for luxury vehicles. Build, price & buy online.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: site.name }],
  },
};

const TRUST = ["30+ marques fitted", "1,200+ vehicle templates", "ISO 9001:2015", "OEKO-TEX® certified", "5–7 day atelier build"];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization", name: site.name, url: site.url, logo: `${site.url}/logo.png`,
      description: site.description, telephone: site.phoneDisplay, slogan: site.tagline,
      // email deliberately omitted while site.emailReachable is false — publishing
      // an unroutable address in Organization schema sends enquiries into a void.
      ...(site.emailReachable ? { email: site.email } : {}),
      areaServed: "Worldwide", sameAs: [site.socials.instagram.url, site.socials.facebook.url],
      founder: { "@type": "Person", name: "Jessie Kang" },
    },
    {
      "@type": "Product", name: "Bespoke Dual-Layer Leather Car Mats", brand: { "@type": "Brand", name: site.name },
      description: site.description, material: "Full-grain leather", areaServed: "Worldwide",
      offers: { "@type": "AggregateOffer", priceCurrency: "MYR", lowPrice: "899", availability: "https://schema.org/MadeToOrder", seller: { "@type": "Organization", name: site.name } },
    },
  ],
};

export default function Home() {
  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi MATNESS! I'd like a quote. My vehicle is: ")}`;
  const monoFam = body.style.fontFamily;
  return (
    <div style={{ "--v2-display": display.style.fontFamily, "--v2-body": body.style.fontFamily, "--v2-mono": monoFam, fontFamily: "var(--v2-body)", background: "transparent", color: TEXT } as React.CSSProperties}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <CinematicBackdrop />

      <SwatchProvider>
        <header className="sticky top-0 z-40 border-b backdrop-blur-md" style={{ background: "rgba(20,16,9,0.7)", borderColor: "rgba(255,255,255,.08)" }}>
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
            <a href="#top" className="flex items-center" aria-label="MATNESS home">
              <Image src="/logo.png" alt="MATNESS" width={200} height={72} className="h-9 w-auto sm:h-10" priority />
            </a>
            <nav className="hidden gap-7 text-[0.68rem] uppercase tracking-[0.2em] md:flex" style={{ fontFamily: monoFam, color: SUB }}>
              <a href="#configurator">Build &amp; Buy</a><a href="#lookbook">The Cars</a><a href="#atelier">Atelier</a><a href="#faq">FAQ</a>
            </nav>
            <div className="flex items-center gap-3 sm:gap-4">
              <a href={wa} target="_blank" rel="noopener noreferrer" className="hidden text-[0.64rem] uppercase tracking-[0.16em] md:inline" style={{ fontFamily: monoFam, color: SUB }}>WhatsApp</a>
              <Cart />
              <a href="#configurator" className="hidden items-center rounded-full px-4 py-2.5 text-[0.68rem] uppercase tracking-[0.15em] md:inline-flex" style={{ fontFamily: monoFam, background: TEXT, color: BG }}>Build &amp; Buy</a>
              <MobileNav />
            </div>
          </div>
        </header>

        <main className="relative">
          <HeroSlider />
          <V2Hero />
          <div className="border-y" style={{ background: "rgba(20,16,9,0.55)", backdropFilter: "blur(2px)", borderColor: "rgba(255,255,255,.08)" }}>
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-2 px-5 py-4 text-[0.62rem] uppercase tracking-[0.22em] sm:px-8" style={{ fontFamily: monoFam, color: "rgba(239,231,216,.72)" }}>
              {TRUST.map((t, i) => (<span key={t} className="flex items-center gap-3">{i > 0 && <span style={{ color: BRASS }}>·</span>}{t}</span>))}
            </div>
          </div>
          <ProblemSection />
          <LayerStack />
          <ComparisonTable />
          <ProConfigurator />
          <ValueStack />
          <GuaranteeSeal />
          <SignatureLookbook />
          <ProcessStrip />
          <InstallSteps />
          <Showcase />
          <FounderTrust />
          <FaqAccordion />
          <V2Footer />
        </main>

        <StickyActionBar />
        <WhatsAppFab />
      </SwatchProvider>
    </div>
  );
}
