import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { CHECKOUT_COOKIE } from "@/lib/cart";
import { getOrderSummary } from "@/lib/orders";
import { siteUrl, stripe } from "@/lib/stripe";

const ORDER_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Stripe's cancel_url. A browser redirect, so it changes no order state
// itself. It asks Stripe to expire the session early (instead of waiting the
// full 30 minutes), and Stripe's checkout.session.expired webhook then
// releases the stock. Only the browser that started this checkout
// (checkout_order cookie) can trigger that.
export async function GET(request: NextRequest) {
  const orderId = request.nextUrl.searchParams.get("order");
  const cookieStore = await cookies();
  // Redirect to the configured origin, not one derived from the request.
  const response = NextResponse.redirect(`${siteUrl()}/cart?canceled`);

  if (
    !orderId ||
    !ORDER_ID.test(orderId) ||
    cookieStore.get(CHECKOUT_COOKIE)?.value !== orderId
  ) {
    return response;
  }
  response.cookies.delete(CHECKOUT_COOKIE);

  const order = await getOrderSummary({ orderId });
  if (order?.status !== "pending" || !order.stripeCheckoutSessionId) {
    return response;
  }

  try {
    await stripe().checkout.sessions.expire(order.stripeCheckoutSessionId);
  } catch (error) {
    // Already completed or expired; the webhook has (or will have) the
    // final word either way.
    console.warn("Could not expire Checkout Session", error);
  }
  return response;
}
