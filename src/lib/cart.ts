import "server-only";

import { cookies } from "next/headers";

// The cart is a cookie of product IDs and quantities only ("12:1,7:2").
// Nothing in it is trusted: it holds no prices, every value is validated
// here, and checkout re-reads prices and stock from the database. So it
// isn't signed; a tampered cookie can only change its owner's own cart.

export const CART_COOKIE = "cart";
/** Set by startCheckout so a cancel_url return can only cancel its own order. */
export const CHECKOUT_COOKIE = "checkout_order";

export const MAX_QTY_PER_LINE = 10;
export const MAX_CART_LINES = 20;

export type CartLine = { productId: number; quantity: number };

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
} as const;

function isPositiveInt(value: number) {
  return Number.isSafeInteger(value) && value > 0;
}

export function parseCart(raw: string | undefined): CartLine[] {
  if (!raw) return [];
  const merged = new Map<number, number>();
  for (const part of raw.split(",").slice(0, MAX_CART_LINES * 2)) {
    const match = /^(\d{1,9}):(\d{1,3})$/.exec(part.trim());
    if (!match) continue;
    const productId = Number(match[1]);
    const quantity = Number(match[2]);
    if (!isPositiveInt(productId) || !isPositiveInt(quantity)) continue;
    merged.set(productId, (merged.get(productId) ?? 0) + quantity);
  }
  return [...merged].slice(0, MAX_CART_LINES).map(([productId, quantity]) => ({
    productId,
    quantity: Math.min(quantity, MAX_QTY_PER_LINE),
  }));
}

function serializeCart(lines: CartLine[]) {
  return lines.map((l) => `${l.productId}:${l.quantity}`).join(",");
}

export async function readCart(): Promise<CartLine[]> {
  return parseCart((await cookies()).get(CART_COOKIE)?.value);
}

/** Only callable from Server Actions or Route Handlers. */
export async function writeCart(lines: CartLine[]) {
  const store = await cookies();
  const clean = parseCart(serializeCart(lines));
  if (clean.length === 0) store.delete(CART_COOKIE);
  else store.set(CART_COOKIE, serializeCart(clean), cookieOptions);
}

export async function setCheckoutOrder(orderId: string) {
  (await cookies()).set(CHECKOUT_COOKIE, orderId, {
    ...cookieOptions,
    maxAge: 60 * 60 * 24,
  });
}

export async function readCheckoutOrder() {
  return (await cookies()).get(CHECKOUT_COOKIE)?.value;
}

export async function clearCheckoutOrder() {
  (await cookies()).delete(CHECKOUT_COOKIE);
}
