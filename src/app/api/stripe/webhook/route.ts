import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import type Stripe from "stripe";

import { applyCheckoutEvent, type SessionEventType } from "@/lib/orders";
import { stripe, webhookSecret } from "@/lib/stripe";

// The single source of payment and order state. Steps:
// 1. Verify the Stripe signature against the raw, unparsed body. Nothing in
//    the request is read before that succeeds.
// 2. Act only on the four Checkout events this flow needs; acknowledge and
//    ignore everything else.
// 3. applyCheckoutEvent records the event ID and applies the change in one
//    transaction, so duplicate deliveries are no-ops. On an unexpected error
//    the transaction (ledger row included) rolls back and we return 500, so
//    Stripe's retry is processed from scratch.

const HANDLED: ReadonlySet<string> = new Set<SessionEventType>([
  "checkout.session.completed", // paid → paid; delayed method → processing
  "checkout.session.async_payment_succeeded", // processing → paid
  "checkout.session.async_payment_failed", // processing → failed, release stock
  "checkout.session.expired", // pending → expired, release stock
]);

function isHandled(
  event: Stripe.Event,
): event is Stripe.Event & { type: SessionEventType } {
  return HANDLED.has(event.type);
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, signature, webhookSecret());
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  if (!isHandled(event)) {
    return Response.json({ received: true, ignored: true });
  }

  try {
    const session = event.data.object as Stripe.Checkout.Session;
    const result = await applyCheckoutEvent({
      id: event.id,
      type: event.type,
      session,
    });
    if (result.stockChanged) revalidateTag("products", { expire: 0 });
    if (
      result.outcome === "needs_review" ||
      result.outcome === "unknown_order"
    ) {
      console.warn(`Stripe ${event.type} ${event.id}: ${result.outcome}`, {
        orderId: result.orderId,
        session: session.id,
      });
    }
    return Response.json({ received: true, outcome: result.outcome });
  } catch (error) {
    console.error(`Stripe webhook ${event.id} failed`, error);
    return new Response("Webhook handler failed", { status: 500 });
  }
}
