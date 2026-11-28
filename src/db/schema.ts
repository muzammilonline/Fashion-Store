import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const categories = pgTable("categories", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const products = pgTable(
  "products",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    /** Price in minor units (cents). */
    priceCents: integer("price_cents").notNull(),
    images: text("images")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    isNew: boolean("is_new").notNull().default(false),
    /** Units on hand. One number per product (no variants or warehouses). */
    stockQuantity: integer("stock_quantity").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("products_category_id_idx").on(table.categoryId),
    check("products_price_cents_nonnegative", sql`${table.priceCents} >= 0`),
    check(
      "products_stock_quantity_nonnegative",
      sql`${table.stockQuantity} >= 0`,
    ),
  ],
);

/**
 * Order lifecycle. Every transition is a guarded UPDATE in src/lib/orders.ts.
 * - pending:    stock reserved, Checkout Session open
 * - processing: Checkout completed with a delayed payment method, not yet paid
 * - paid:       payment confirmed by Stripe (terminal)
 * - failed:     session creation or delayed payment failed, stock released
 * - expired:    Checkout Session expired or abandoned, stock released
 * - canceled:   reserved for manual cancellation (stock released)
 */
export const orderStatus = pgEnum("order_status", [
  "pending",
  "processing",
  "paid",
  "failed",
  "expired",
  "canceled",
]);

export type ShippingDetails = {
  name: string | null;
  address: {
    line1: string | null;
    line2: string | null;
    city: string | null;
    state: string | null;
    postal_code: string | null;
    country: string | null;
  } | null;
};

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    status: orderStatus("status").notNull().default("pending"),
    currency: text("currency").notNull().default("usd"),
    /** Sum of order_items computed from database prices at checkout start. */
    subtotalCents: integer("subtotal_cents").notNull(),
    /** What Stripe reports was charged (set from the completed session). */
    amountTotalCents: integer("amount_total_cents"),
    email: text("email"),
    shipping: jsonb("shipping").$type<ShippingDetails>(),
    stripeCheckoutSessionId: text("stripe_checkout_session_id").unique(),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    /** Matches the Checkout Session's expires_at. */
    reservationExpiresAt: timestamp("reservation_expires_at", {
      withTimezone: true,
    }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    /** Set once when reserved stock is returned; guards double release. */
    stockReleasedAt: timestamp("stock_released_at", { withTimezone: true }),
    /** Stripe's amount or currency didn't match the order. Not fulfilled. */
    needsReview: boolean("needs_review").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("orders_status_idx").on(table.status),
    check(
      "orders_subtotal_cents_nonnegative",
      sql`${table.subtotalCents} >= 0`,
    ),
    check(
      "orders_amount_total_cents_nonnegative",
      sql`${table.amountTotalCents} >= 0`,
    ),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    /** Snapshots taken at checkout start; later catalogue edits don't apply. */
    productName: text("product_name").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (table) => [
    unique("order_items_order_product_unique").on(
      table.orderId,
      table.productId,
    ),
    index("order_items_product_id_idx").on(table.productId),
    check("order_items_quantity_positive", sql`${table.quantity} > 0`),
    check(
      "order_items_unit_price_cents_nonnegative",
      sql`${table.unitPriceCents} >= 0`,
    ),
  ],
);

/** Ledger of processed Stripe webhook events, for deduplication. */
export const stripeEvents = pgTable("stripe_events", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  orderItems: many(orderItems),
}));

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export type CategoryRow = typeof categories.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type NewCategoryRow = typeof categories.$inferInsert;
export type NewProductRow = typeof products.$inferInsert;
export type OrderRow = typeof orders.$inferSelect;
export type OrderItemRow = typeof orderItems.$inferSelect;
export type OrderStatus = (typeof orderStatus.enumValues)[number];
