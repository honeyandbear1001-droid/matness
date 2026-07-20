import type { Metadata } from "next";
import { Bodoni_Moda, Manrope, Space_Mono } from "next/font/google";
import ChromaticPreview from "@/components/ChromaticPreview";

const display = Bodoni_Moda({ subsets: ["latin"], display: "swap" });
const body = Manrope({ subsets: ["latin"], display: "swap" });
const mono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], display: "swap" });

export const metadata: Metadata = {
  title: "MATNESS — Preview: Chromatic Couture",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ChromaticPreview displayClass={display.className} bodyClass={body.className} monoClass={mono.className} />;
}
