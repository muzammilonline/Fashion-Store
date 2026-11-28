"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { getProducts } from "@/db/queries";
import {
  MAX_QTY_PER_LINE,
  readCart,
  setCheckoutOrder,
  writeCart,
} from "@/lib/cart";
import {
  attachSession,
  CURRENCY,
  releaseOrder,
  reserveOrder,
} from "@/lib/orders";
import { siteUrl, stripe } from "@/lib/stripe";

function parseId(value: FormDataEntryValue | null) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** Soft stock check against the cached catalogue; checkout re-checks. */
async function availableStock(productId: number) {
  const product = (await getProducts()).find((p) => p.id === productId);
  return product?.stockQuantity ?? 0;
}

export type AddToCartState = { status: "idle" | "added" | "unavailable" };

export async function addToCart(
  _prev: AddToCartState,
  formData: FormData,
): Promise<AddToCartState> {
  const productId = parseId(formData.get("productId"));
  if (!productId) return { status: "unavailable" };

  const stock = await availableStock(productId);
  const cart = await readCart();
  const current = cart.find((l) => l.productId === productId)?.quantity ?? 0;
  const next = Math.min(current + 1, MAX_QTY_PER_LINE, stock);
  if (next <= current) return { status: "unavailable" };

  await writeCart([
    ...cart.filter((l) => l.productId !== productId),
    { productId, quantity: next },
  ]);
  return { status: "added" };
}

export async function setQuantity(formData: FormData) {
  const productId = parseId(formData.get("productId"));
  const quantity = Number(formData.get("quantity"));
  if (!productId || !Number.isSafeInteger(quantity)) return;

  const cart = await readCart();
  if (quantity <= 0) {
    await writeCart(cart.filter((l) => l.productId !== productId));
    return;
  }
  // Soft clamp to known stock (kept at least 1, so a sold-out line stays
  // visible with its warning instead of vanishing). Checkout re-checks.
  const stock = await availableStock(productId);
  const next = Math.min(quantity, MAX_QTY_PER_LINE, Math.max(stock, 1));
  await writeCart(
    cart.map((l) =>
      l.productId === productId ? { productId, quantity: next } : l,
    ),
  );
}

export async function removeFromCart(formData: FormData) {
  const productId = parseId(formData.get("productId"));
  if (!productId) return;
  await writeCart((await readCart()).filter((l) => l.productId !== productId));
}

export async function clearCart() {
  await writeCart([]);
}

/**
 * Reserve stock and create the order from database prices, then hand off
 * to Stripe Checkout. The client sends nothing but the cart cookie.
 */
export async function startCheckout() {
  const lines = await readCart();
  if (lines.length === 0) redirect("/cart");

  const reservation = await reserveOrder(lines);
  if (!reservation.ok) redirect("/cart?error=stock");
  updateTag("products");

  const { orderId, items, expiresAt } = reservation;
  const origin = siteUrl();

  let sessionUrl: string | null = null;
  try {
    const session = await stripe().checkout.sessions.create(
      {
        mode: "payment",
        currency: CURRENCY,
        line_items: items.map((item) => ({
          quantity: item.quantity,
          price_data: {
            currency: CURRENCY,
            unit_amount: item.unitPriceCents,
            product_data: {
              name: item.productName,
              images: item.image ? [item.image] : undefined,
              metadata: { product_id: String(item.productId) },
            },
          },
        })),
        client_reference_id: orderId,
        metadata: { order_id: orderId },
        payment_intent_data: { metadata: { order_id: orderId } },
        expires_at: Math.floor(expiresAt.getTime() / 1000),
        shipping_address_collection: { allowed_countries: ["US"] },
        shipping_options: [
          {
            shipping_rate_data: {
              display_name: "Free shipping",
              type: "fixed_amount",
              fixed_amount: { amount: 0, currency: CURRENCY },
            },
          },
        ],
        success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/checkout/cancel?order=${orderId}`,
      },
      { idempotencyKey: `checkout-order-${orderId}` },
    );
    await attachSession(orderId, session.id);
    sessionUrl = session.url;
  } catch (error) {
    console.error("Stripe Checkout Session creation failed", error);
  }

  if (!sessionUrl) {
    // Compensate: give the reserved stock back.
    await releaseOrder(orderId, "failed");
    updateTag("products");
    redirect("/cart?error=payment");
  }

  await setCheckoutOrder(orderId);
  redirect(sessionUrl);
}
