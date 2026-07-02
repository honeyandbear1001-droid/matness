import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import DatumPreview from "@/components/DatumPreview";

const display = Archivo({ subsets: ["latin"], display: "swap" });
const body = Archivo({ subsets: ["latin"], display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  title: "MATNESS — Preview: Datum",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <DatumPreview displayClass={display.className} bodyClass={body.className} monoClass={mono.className} />;
}
