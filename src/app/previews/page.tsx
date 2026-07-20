import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "MATNESS — Design Directions",
  robots: { index: false, follow: false },
};

const DIRECTIONS = [
  {
    href: "/v2",
    name: "Maison Swatch × Datum",
    tag: "★ The build — full page",
    desc: "The chosen direction, assembled: parchment + swatch system + Datum precision callouts, Jessie for trust, a souped-up interactive configurator, two scroll-3D trust sections (Higgsfield-ready), and a great footer.",
    swatches: ["#A41E2C", "#5A2230", "#B0703A", "#36231C", "#C8102E"],
    bg: "#ECE3D2",
    ink: "#1B1410",
  },
  {
    href: "/preview",
    name: "Maison Swatch",
    tag: "Recommended hybrid",
    desc: "Warm parchment ground; the leather swatch-deck is the brand + navigation + funnel; gold demoted to one embossed hallmark.",
    swatches: ["#A41E2C", "#5A2230", "#B0703A", "#36231C", "#D9C7A8"],
    bg: "#ECE3D2",
    ink: "#1B1410",
  },
  {
    href: "/preview-maison",
    name: "Leather Maison",
    tag: "The saddle-stitch seam",
    desc: "Couture leather-goods identity built like the product — colour panels joined by a real slanted hand-stitch seam.",
    swatches: ["#4D1626", "#A9734A", "#EAE0CE", "#CDBBA0", "#997A3B"],
    bg: "#221A14",
    ink: "#EAE0CE",
  },
  {
    href: "/preview-datum",
    name: "Datum",
    tag: "The atelier spec sheet",
    desc: "Precision-drawing aesthetic: the laser-measured fit is the brand — drafting vellum, dimension callouts, one cutting-line red.",
    swatches: ["#F1F0EA", "#1A1916", "#C8102E", "#8B8A80", "#A8843C"],
    bg: "#F1F0EA",
    ink: "#1A1916",
  },
  {
    href: "/preview-sigillum",
    name: "Sigillum",
    tag: "The hallmark",
    desc: "Quiet-luxury maison built around the gold badge as an embossed wax-seal monogram. Restraint and negative space as the flex.",
    swatches: ["#E8E1D3", "#221912", "#A17C3C", "#B0612E", "#5A2230"],
    bg: "#E8E1D3",
    ink: "#221912",
  },
  {
    href: "/preview-chromatic",
    name: "Chromatic Couture",
    tag: "The fan-deck",
    desc: "The colourways ARE the brand — bold, full-bleed saturated colour worlds, oversized didone type, editorial colour-blocking.",
    swatches: ["#A41E2C", "#B0703A", "#36231C", "#16110E", "#C6A050"],
    bg: "#16110E",
    ink: "#F6F1E8",
  },
];

export default function PreviewsIndex() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-16 sm:px-8" style={{ background: "#0e0c0b", color: "#efe9df" }}>
      <p className="text-xs font-semibold uppercase tracking-[0.3em]" style={{ color: "#A17C3C" }}>
        MATNESS · Design Directions
      </p>
      <h1 className="mt-4 text-3xl font-semibold sm:text-5xl" style={{ fontFamily: "Georgia, serif" }}>
        Five looks. Pick the one that feels like the brand.
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/60">
        Each is a live, scoped preview — the real site is untouched. Tap into any
        one and try the interactions (swatch decks, the dual-layer lift, the
        seal). Then tell me which direction to roll across the whole site.
      </p>

      <div className="mt-12 grid gap-5 sm:grid-cols-2">
        {DIRECTIONS.map((d) => (
          <Link
            key={d.href}
            href={d.href}
            className="group block overflow-hidden rounded-2xl border border-white/10 transition-transform hover:-translate-y-1"
            style={{ background: d.bg, color: d.ink }}
          >
            <div className="flex h-full flex-col p-6">
              <div className="flex items-center justify-between">
                <span className="text-[0.65rem] font-semibold uppercase tracking-[0.2em]" style={{ opacity: 0.6 }}>
                  {d.tag}
                </span>
                <span className="text-[0.65rem] uppercase tracking-widest" style={{ opacity: 0.5 }}>
                  View →
                </span>
              </div>
              <h2 className="mt-3 text-2xl font-semibold sm:text-3xl" style={{ fontFamily: "Georgia, serif" }}>
                {d.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed" style={{ opacity: 0.75 }}>
                {d.desc}
              </p>
              <div className="mt-5 flex gap-1.5">
                {d.swatches.map((s, i) => (
                  <span key={i} className="h-6 w-6 rounded-full ring-1 ring-black/10" style={{ background: s }} />
                ))}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
