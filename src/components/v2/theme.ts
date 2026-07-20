/* Shared design tokens — v2 "Maison Swatch × Datum", DARK LUXE.
 * Warm near-black ground, cream text, leather colourways as the accent system,
 * brass reserved for the hallmark, Datum red for precision lines only. */

export const BG = "#141009"; // page ground — warm near-black (never pure #000)
export const BG2 = "#1B140E"; // alternate section ground
export const SURFACE = "#221A12"; // cards / fields
export const SURFACE2 = "#2A2017"; // raised / hover
export const TEXT = "#EFE7D8"; // primary cream text
export const SUB = "#9F9079"; // muted text
export const BRASS = "#C7A45A"; // the embossed hallmark + hairline accents only
export const DATUM = "#E2474F"; // Datum signal red — precision lines, never decoration
export const LINE = "rgba(255,255,255,0.10)"; // hairline
export const ONDARK = "#F3ECDD"; // CTA text on a dark leather colour
export const ONLIGHT = "#1B1410"; // CTA text on a light leather colour
export const accentOnDark = "#D8B66E"; // accessible warm-gold accent for text/rings on dark ground (≈9.9:1 on BG) — distinct from BRASS (hallmark-only)

export type V2Colour = {
  name: string;
  code: string;
  hex: string;
  image: string;
  image2: string;
  dark: boolean; // true if CTA text on this colour should be light
};

export const COLOURS: V2Colour[] = [
  { name: "Magma Red", code: "MG-02", hex: "#A41E2C", image: "/product/magma-red.jpg", image2: "/product/magma-red-2.jpg", dark: true },
  { name: "Bordeaux", code: "BX-04", hex: "#5A2230", image: "/product/bordeaux.jpg", image2: "/product/bordeaux-2.jpg", dark: true },
  { name: "Ruby Red", code: "RB-01", hex: "#7A1020", image: "/product/bordeaux-alt.jpg", image2: "/product/bordeaux-alt-2.jpg", dark: true },
  { name: "Canyon Tan", code: "CT-05", hex: "#B0703A", image: "/product/canyon-tan.jpg", image2: "/product/canyon-tan-2.jpg", dark: false },
  { name: "Mocca Brown", code: "MC-06", hex: "#36231C", image: "/product/mocca-brown.jpg", image2: "/product/mocca-brown-2.jpg", dark: true },
  { name: "Silk Beige", code: "SB-07", hex: "#D9C7A8", image: "/product/silk-beige.jpg", image2: "/product/silk-beige-2.jpg", dark: false },
  { name: "Classic Black", code: "CB-08", hex: "#1E1611", image: "/product/classic-black.jpg", image2: "/product/classic-black-2.jpg", dark: true },
];
