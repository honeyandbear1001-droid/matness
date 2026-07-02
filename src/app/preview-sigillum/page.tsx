import type { Metadata } from "next";
import { Cormorant, Hanken_Grotesk, IBM_Plex_Mono } from "next/font/google";
import SigillumPreview from "@/components/SigillumPreview";

const display = Cormorant({ subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  title: "MATNESS — Preview: Sigillum",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <SigillumPreview displayClass={display.className} bodyClass={body.className} monoClass={mono.className} />;
}
