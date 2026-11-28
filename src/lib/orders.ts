import "server-only";

import { and, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import type Stripe from "stripe";

import {
  orderItems,
  orders,
  products,
  stripeEvents,
  type OrderStatus,
  type ShippingDetails,
} from "@/db/schema";
import { db } from "@/db";
import { txDb, type Tx } from "@/db/tx";
import type { CartLine } from "@/lib/cart";

// Every order write lives here. The rules:
// - Prices and stock come from the database, read under row locks.
// - Each status change is a guarded UPDATE (WHERE status IN ...), so replays
//   and out-of-order webhook events can't move an order backwards.
// - Stock is released at most once (guarded by stock_released_at).
// - Only a signature-verified Stripe webhook event can mark an order paid
//   (applyCheckoutEvent). Redirect pages are read-only.

/** Stripe's minimum Checkout Session lifetime. */
export const RESERVATION_MINUTES = 30;
export const CURRENCY = "usd";

export type ReservedItem = {
  productId: number;
  productName: string;
  unitPriceCents: number;
  quantity: number;
  image: string | undefined;
};

export type StockProblem = {
  productId: number;
  name: string | null;
  available: number;
  requested: number;
};

export type ReserveResult =
  | {
      ok: true;
      orderId: string;
      items: ReservedItem[];
      subtotalCents: number;
      expiresAt: Date;
    }
  | { ok: false; problems: StockProblem[] };

class StockConflict extends Error {
  constructor(readonly problems: StockProblem[]) {
    super("Insufficient stock");
  }
}

/**
 * Atomically check stock, create a pending order with price snapshots and
 * decrement stock. Either all of it happens or none of it does.
 */
export async function reserveOrder(lines: CartLine[]): Promise<ReserveResult> {
  if (lines.length === 0) return { ok: false, problems: [] };
  const ids = lines.map((l) => l.productId);

  try {
    return await txDb.transaction(async (tx) => {
      // Lock in a stable order so concurrent checkouts can't deadlock.
      const rows = await tx
        .select({
          id: products.id,
          name: products.name,
          priceCents: products.priceCents,
          stockQuantity: products.stockQuantity,
          images: products.images,
        })
        .from(products)
        .where(inArray(products.id, ids))
        .orderBy(products.id)
        .for("update");
      const byId = new Map(rows.map((r) => [r.id, r]));

      const problems: StockProblem[] = [];
      for (const line of lines) {
        const row = byId.get(line.productId);
        if (!row || row.stockQuantity < line.quantity) {
          problems.push({
            productId: line.productId,
            name: row?.name ?? null,
            available: row?.stockQuantity ?? 0,
            requested: line.quantity,
          });
        }
      }
      if (problems.length > 0) throw new StockConflict(problems);

      const items: ReservedItem[] = lines.map((line) => {
        const row = byId.get(line.productId)!;
        return {
          productId: row.id,
          productName: row.name,
          unitPriceCents: row.priceCents,
          quantity: line.quantity,
          image: row.images[0],
        };
      });
      const subtotalCents = items.reduce(
        (sum, i) => sum + i.unitPriceCents * i.quantity,
        0,
      );
      const expiresAt = new Date(
        Date.now() + (RESERVATION_MINUTES + 1) * 60_000,
      );

      const [order] = await tx
        .insert(orders)
        .values({
          currency: CURRENCY,
          subtotalCents,
          reservationExpiresAt: expiresAt,
        })
        .returning({ id: orders.id });

      await tx.insert(orderItems).values(
        items.map((i) => ({
          orderId: order.id,
          productId: i.productId,
          productName: i.productName,
          unitPriceCents: i.unitPriceCents,
          quantity: i.quantity,
        })),
      );

      for (const item of items) {
        // The row is locked and checked above; the WHERE (and the table's
        // CHECK) are a second line of defence against overselling.
        const updated = await tx
          .update(products)
          .set({
            stockQuantity: sql`${products.stockQuantity} - ${item.quantity}`,
          })
          .where(
            and(
              eq(products.id, item.productId),
              gte(products.stockQuantity, item.quantity),
            ),
          )
          .returning({ id: products.id });
        if (updated.length === 0) {
          throw new StockConflict([
            {
              productId: item.productId,
              name: item.productName,
              available: 0,
              requested: item.quantity,
            },
          ]);
        }
      }

      return {
        ok: true as const,
        orderId: order.id,
        items,
        subtotalCents,
        expiresAt,
      };
    });
  } catch (error) {
    if (error instanceof StockConflict) {
      return { ok: false, problems: error.problems };
    }
    throw error;
  }
}

export async function attachSession(orderId: string, sessionId: string) {
  await txDb
    .update(orders)
    .set({ stripeCheckoutSessionId: sessionId })
    .where(and(eq(orders.id, orderId), isNull(orders.stripeCheckoutSessionId)));
}

type ReleaseStatus = Extract<OrderStatus, "failed" | "expired" | "canceled">;

/**
 * Move an unpaid order to a terminal status and return its stock, once.
 * Returns true if stock was returned.
 */
async function releaseInTx(
  tx: Tx,
  orderId: string,
  status: ReleaseStatus,
): Promise<boolean> {
  const released = await tx
    .update(orders)
    .set({ status, stockReleasedAt: new Date() })
    .where(
      and(
        eq(orders.id, orderId),
        inArray(orders.status, ["pending", "processing"]),
        isNull(orders.stockReleasedAt),
      ),
    )
    .returning({ id: orders.id });
  if (released.length === 0) return false;

  const items = await tx
    .select({
      productId: orderItems.productId,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(orderItems.productId);
  for (const item of items) {
    await tx
      .update(products)
      .set({
        stockQuantity: sql`${products.stockQuantity} + ${item.quantity}`,
      })
      .where(eq(products.id, item.productId));
  }
  return true;
}

export async function releaseOrder(orderId: string, status: ReleaseStatus) {
  return txDb.transaction((tx) => releaseInTx(tx, orderId, status));
}

export type ApplyResult = {
  outcome:
    | "duplicate"
    | "unknown_order"
    | "paid"
    | "processing"
    | "released"
    | "needs_review"
    | "unchanged";
  stockChanged: boolean;
  orderId?: string;
};

/** The only events the current checkout flow needs. */
export type SessionEventType =
  | "checkout.session.completed"
  | "checkout.session.async_payment_succeeded"
  | "checkout.session.async_payment_failed"
  | "checkout.session.expired";

function idOf(value: string | { id: string } | null) {
  return typeof value === "string" ? value : (value?.id ?? null);
}

function shippingFrom(
  session: Stripe.Checkout.Session,
): ShippingDetails | null {
  const details = session.collected_information?.shipping_details;
  if (!details) return null;
  const a = details.address;
  return {
    name: details.name ?? null,
    address: a
      ? {
          line1: a.line1,
          line2: a.line2,
          city: a.city,
          state: a.state,
          postal_code: a.postal_code,
          country: a.country,
        }
      : null,
  };
}

/**
 * Apply a signature-verified Stripe Checkout event to its order. This is the
 * only code path that moves an order to processing, paid, failed or expired;
 * only the webhook route calls it. Browser redirects (success/cancel URLs)
 * never change payment or order state.
 *
 * Duplicate deliveries are absorbed twice over: the event ID is recorded in
 * stripe_events in the same transaction (a replay finds it and stops), and
 * every status change is a guarded UPDATE, so even out-of-order events
 * can't move an order backwards.
 */
export async function applyCheckoutEvent(event: {
  id: string;
  type: SessionEventType;
  session: Stripe.Checkout.Session;
}): Promise<ApplyResult> {
  const { session } = event;
  return txDb.transaction(async (tx): Promise<ApplyResult> => {
    const inserted = await tx
      .insert(stripeEvents)
      .values({ id: event.id, type: event.type })
      .onConflictDoNothing()
      .returning({ id: stripeEvents.id });
    if (inserted.length === 0) {
      return { outcome: "duplicate", stockChanged: false };
    }

    const orderId = session.metadata?.order_id ?? session.client_reference_id;
    if (!orderId || !/^[0-9a-f-]{36}$/i.test(orderId)) {
      return { outcome: "unknown_order", stockChanged: false };
    }

    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .for("update");
    // The session must be the one we created for this order. A null ID means
    // the attach step after creation didn't run; adopt the session then.
    if (
      !order ||
      (order.stripeCheckoutSessionId !== null &&
        order.stripeCheckoutSessionId !== session.id)
    ) {
      return { outcome: "unknown_order", stockChanged: false, orderId };
    }

    const { type } = event;

    if (
      type === "checkout.session.expired" ||
      type === "checkout.session.async_payment_failed"
    ) {
      const status = type === "checkout.session.expired" ? "expired" : "failed";
      const released = await releaseInTx(tx, order.id, status);
      return {
        outcome: released ? "released" : "unchanged",
        stockChanged: released,
        orderId,
      };
    }

    if (session.status !== "complete") {
      return { outcome: "unchanged", stockChanged: false, orderId };
    }

    const details = {
      stripeCheckoutSessionId: session.id,
      stripePaymentIntentId: idOf(session.payment_intent),
      amountTotalCents: session.amount_total,
      email: session.customer_details?.email ?? null,
      shipping: shippingFrom(session),
    };

    const isPaid =
      type === "checkout.session.async_payment_succeeded" ||
      session.payment_status === "paid";

    if (!isPaid) {
      // Delayed payment method: completed, funds not yet confirmed. Stock
      // stays reserved until async_payment_succeeded/failed arrives.
      const moved = await tx
        .update(orders)
        .set({ ...details, status: "processing" })
        .where(and(eq(orders.id, order.id), eq(orders.status, "pending")))
        .returning({ id: orders.id });
      return {
        outcome: moved.length ? "processing" : "unchanged",
        stockChanged: false,
        orderId,
      };
    }

    // Never trust that Stripe charged what we expect: compare with our
    // own snapshot. Shipping is free and there's no tax, so they must match.
    const [{ total }] = await tx
      .select({
        total: sql<number>`coalesce(sum(${orderItems.unitPriceCents} * ${orderItems.quantity}), 0)::int`,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));
    const amountMatches =
      session.amount_total === total &&
      session.amount_total === order.subtotalCents &&
      session.currency === order.currency;
    // Paid for an order whose stock was already released (shouldn't happen,
    // since we never expire sessions locally): fulfil by hand.
    const releasedAlready =
      order.status !== "pending" && order.status !== "processing";

    if (!amountMatches || releasedAlready) {
      if (order.status !== "paid") {
        await tx
          .update(orders)
          .set({ ...details, needsReview: true })
          .where(eq(orders.id, order.id));
      }
      return {
        outcome: order.status === "paid" ? "unchanged" : "needs_review",
        stockChanged: false,
        orderId,
      };
    }

    const moved = await tx
      .update(orders)
      .set({ ...details, status: "paid", paidAt: new Date() })
      .where(
        and(
          eq(orders.id, order.id),
          inArray(orders.status, ["pending", "processing"]),
        ),
      )
      .returning({ id: orders.id });
    return {
      outcome: moved.length ? "paid" : "unchanged",
      stockChanged: false,
      orderId,
    };
  });
}

const summaryColumns = {
  id: orders.id,
  status: orders.status,
  subtotalCents: orders.subtotalCents,
  currency: orders.currency,
  email: orders.email,
  needsReview: orders.needsReview,
  stripeCheckoutSessionId: orders.stripeCheckoutSessionId,
  shipping: orders.shipping,
  createdAt: orders.createdAt,
  paidAt: orders.paidAt,
};

/**
 * Read-only. Shows what the webhook has recorded; never updates. Uses the
 * HTTP client like other reads (the Pool is for transactional writes), and
 * is deliberately uncached: order status must be live.
 */
export async function getOrderSummary(
  by: { orderId: string } | { sessionId: string },
) {
  const [order] = await db
    .select(summaryColumns)
    .from(orders)
    .where(
      "orderId" in by
        ? eq(orders.id, by.orderId)
        : eq(orders.stripeCheckoutSessionId, by.sessionId),
    );
  if (!order) return null;
  const orderId = order.id;
  // Name and price come from the order's snapshot (what was charged), not
  // the live catalogue; only the image is looked up from the product.
  const rows = await db
    .select({
      productId: orderItems.productId,
      productName: orderItems.productName,
      unitPriceCents: orderItems.unitPriceCents,
      quantity: orderItems.quantity,
      images: products.images,
    })
    .from(orderItems)
    .innerJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, orderId))
    .orderBy(orderItems.id);
  const items = rows.map(({ images, ...item }) => ({
    ...item,
    image: images[0] as string | undefined,
  }));
  return { ...order, items };
}
