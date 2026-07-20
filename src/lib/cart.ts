/* Lightweight client cart — localStorage backed, no dependencies.
 * Components subscribe via the "matness:cart" event (fired on every change). */

import type { CurrencyCode } from "./pricing";

export type CartItem = {
  id: string; // deterministic config key (dedupes identical builds)
  name: string;
  priceCents: number;
  currency: CurrencyCode;
  qty: number;
  meta: {
    vehicle: string;
    material: string;
    carType: string;
    layer: string | null;
    coverage: string;
    colour?: string; // leather colourway name (for the cart line + Stripe spec)
    colourCode?: string; // leather code, e.g. BX-04
    image?: string; // colourway image path, e.g. /product/bordeaux.jpg
  };
};

const KEY = "matness_cart_v1";
const EVENT = "matness:cart";

function read(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

function write(items: CartItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function getCart(): CartItem[] {
  return read();
}

export function cartCount(): number {
  return read().reduce((n, i) => n + i.qty, 0);
}

export function cartSubtotal(items = read()): number {
  return items.reduce((n, i) => n + i.priceCents * i.qty, 0);
}

export function addItem(item: Omit<CartItem, "qty">, qty = 1) {
  const items = read();
  const existing = items.find((i) => i.id === item.id);
  if (existing) existing.qty += qty;
  else items.push({ ...item, qty });
  write(items);
}

export function removeItem(id: string) {
  write(read().filter((i) => i.id !== id));
}

export function setQty(id: string, qty: number) {
  const items = read();
  const it = items.find((i) => i.id === id);
  if (!it) return;
  it.qty = Math.max(1, qty);
  write(items);
}

export function clearCart() {
  write([]);
}

export function onCartChange(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
