/* Installation options shown at checkout. Shared by the cart (display) and
 * /api/checkout (authoritative fee — never trust a client-sent amount). */

import type { CurrencyCode } from "./pricing";

export type InstallType = "self" | "shop";

/** Per-order shop-install fee, in cents. Only currencies listed here offer it. */
export const INSTALL_FEE: Partial<Record<CurrencyCode, number>> = {
  MYR: 12000, // RM120
  SGD: 8000, // S$80
};

export type InstallLocation = {
  id: string;
  name: string;
  address: string;
  currency: CurrencyCode;
};

// Add the Singapore partner here (currency "SGD") once the address is confirmed.
// Until then SGD buyers see only self-install.
export const INSTALL_LOCATIONS: InstallLocation[] = [
  {
    id: "kl-oug",
    name: "MATNESS — Taman OUG",
    address: "32, Jalan Awan Kecil 7, Taman OUG, 58200 Kuala Lumpur",
    currency: "MYR",
  },
  {
    id: "kl-velvet-sheen",
    name: "Velvet Sheen — TTDI",
    address: "30, Lorong Datuk Sulaiman 1, Taman Tun Dr Ismail, 60000 Kuala Lumpur",
    currency: "MYR",
  },
];

export function locationsFor(cur: CurrencyCode): InstallLocation[] {
  return INSTALL_FEE[cur] ? INSTALL_LOCATIONS.filter((l) => l.currency === cur) : [];
}

export function mapsUrl(l: InstallLocation): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.address)}`;
}
