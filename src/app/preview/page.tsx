import type { Metadata } from "next";
import { Instrument_Serif, Hanken_Grotesk, IBM_Plex_Mono } from "next/font/google";
import MaisonSwatchPreview from "@/components/MaisonSwatchPreview";

// Free stand-ins for the recommended paid faces (Canela / Söhne / Söhne Mono).
const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  title: "MATNESS — Design Preview (Maison Swatch)",
  robots: { index: false, follow: false },
};

export default function PreviewPage() {
  return (
    <MaisonSwatchPreview
      displayClass={display.className}
      bodyClass={body.className}
      monoClass={mono.className}
    />
  );
}
