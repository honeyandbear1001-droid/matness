import type { Metadata } from "next";
import { Newsreader, Hanken_Grotesk, IBM_Plex_Mono } from "next/font/google";
import LeatherMaisonPreview from "@/components/LeatherMaisonPreview";

const display = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  title: "MATNESS — Preview: Leather Maison",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <LeatherMaisonPreview displayClass={display.className} bodyClass={body.className} monoClass={mono.className} />;
}
