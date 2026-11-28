import type { Metadata } from "next";
import {
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";

import { ClearCartOnMount } from "@/app/checkout/success/clear-cart";
import { RefreshWhilePending } from "@/app/checkout/success/refresh-while-pending";
import { ButtonLink } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/container";
import type { OrderStatus } from "@/db/schema";
import { getOrderSummary } from "@/lib/orders";
import { cn, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order confirmation",
  robots: { index: false, follow: false },
};

const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;

export default function SuccessPage({
  searchParams,
}: PageProps<"/checkout/success">) {
  return (
    <Section>
      <Container className="max-w-2xl">
        <Suspense fallback={<ConfirmationSkeleton />}>
          <Confirmation searchParams={searchParams} />
        </Suspense>
      </Container>
    </Section>
  );
}

type View = {
  icon: LucideIcon;
  tone?: "success" | "danger";
  spin?: boolean;
  heading: string;
  body: string;
  action: { href: "/products" | "/cart"; label: string };
};

function viewFor(
  status: OrderStatus,
  needsReview: boolean,
  email: string | null,
): View {
  const shop = { href: "/products", label: "Continue shopping" } as const;
  const bag = { href: "/cart", label: "Return to bag" } as const;
  if (needsReview && status !== "paid") {
    return {
      icon: CircleAlert,
      heading: "Payment under review",
      body: "We're checking the details of this payment and will email you shortly. You don't need to pay again.",
      action: shop,
    };
  }
  const views: Record<OrderStatus, View> = {
    paid: {
      icon: CircleCheck,
      tone: "success",
      heading: "Thank you for your order",
      body: `Your payment is confirmed. A receipt is on its way${email ? ` to ${email}` : ""}.`,
      action: shop,
    },
    processing: {
      icon: Clock,
      heading: "Payment processing",
      body: "Your bank is confirming the payment, which can take a few days for some methods. Your items are held, and we'll email you once it clears.",
      action: shop,
    },
    pending: {
      icon: LoaderCircle,
      spin: true,
      heading: "Confirming your payment",
      body: "We're waiting for confirmation from our payment provider. This usually takes a few seconds, so please keep this page open.",
      action: shop,
    },
    failed: {
      icon: CircleX,
      tone: "danger",
      heading: "Payment failed",
      body: "Your payment didn't go through and you haven't been charged. You're welcome to place the order again.",
      action: bag,
    },
    expired: {
      icon: CircleX,
      tone: "danger",
      heading: "Checkout expired",
      body: "This checkout timed out before payment and you haven't been charged. Your bag is still saved, so you can start again.",
      action: bag,
    },
    canceled: {
      icon: CircleX,
      heading: "Order canceled",
      body: "This order was canceled and you haven't been charged.",
      action: shop,
    },
  };
  return views[status];
}

// Stripe's success_url. Reaching it proves nothing about payment, so this
// page is strictly read-only: it shows the status the webhook has recorded
// for this session and refreshes while that is still pending. Only the
// signature-verified webhook marks an order paid.
async function Confirmation({
  searchParams,
}: Pick<PageProps<"/checkout/success">, "searchParams">) {
  const { session_id: sessionId } = await searchParams;
  // Order status is live data: always render at request time.
  await connection();
  if (typeof sessionId !== "string" || !SESSION_ID.test(sessionId)) {
    return <NotFound />;
  }

  const order = await getOrderSummary({ sessionId });
  if (!order) return <NotFound />;

  const { status } = order;
  const view = viewFor(status, order.needsReview, order.email);
  const waiting = status === "pending" && !order.needsReview;
  const Icon = view.icon;
  const itemCount = order.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <>
      {(status === "paid" || status === "processing") && <ClearCartOnMount />}

      <Icon
        className={cn(
          "size-8",
          view.tone === "success" && "text-success",
          view.tone === "danger" && "text-danger",
          view.spin && "animate-spin",
        )}
        strokeWidth={1.25}
        aria-hidden
      />
      <p className="mt-6 type-eyebrow text-muted">
        Order {order.id.slice(0, 8).toUpperCase()}
      </p>
      <h1 className="mt-3 type-headline">{view.heading}</h1>
      <div role="status" aria-live="polite" className="mt-4">
        <p className="type-body text-muted">{view.body}</p>
        {waiting && <RefreshWhilePending />}
      </div>

      <section aria-labelledby="order-items" className="mt-12">
        <h2 id="order-items" className="type-label">
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </h2>
        <ul className="mt-4 divide-y border-y">
          {order.items.map((item) => (
            <li key={item.productId} className="flex gap-4 py-4">
              <div className="media-frame aspect-product w-16 shrink-0 md:w-20">
                {item.image && (
                  <Image
                    src={item.image}
                    alt=""
                    fill
                    sizes="(min-width: 48rem) 5rem, 4rem"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="flex min-w-0 flex-1 justify-between gap-4">
                <div className="min-w-0">
                  <p className="type-body">{item.productName}</p>
                  <p className="type-caption">
                    Qty {item.quantity}
                    {item.quantity > 1 &&
                      ` · ${formatPrice(item.unitPriceCents)} each`}
                  </p>
                </div>
                <p className="shrink-0 type-price">
                  {formatPrice(item.unitPriceCents * item.quantity)}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <dl className="mt-6 flex flex-col gap-3">
          <div className="flex justify-between gap-4">
            <dt className="type-body text-muted">Shipping</dt>
            <dd className="type-price">Free</dd>
          </div>
          <div className="flex justify-between gap-4 border-t pt-4">
            <dt className="type-label">Total</dt>
            <dd className="type-price font-medium">
              {formatPrice(order.subtotalCents)}
            </dd>
          </div>
        </dl>
      </section>

      <OrderDetails order={order} />

      <ButtonLink
        href={view.action.href}
        variant={view.action.href === "/cart" ? "primary" : "secondary"}
        className="mt-10"
      >
        {view.action.label}
      </ButtonLink>
    </>
  );
}

type Order = NonNullable<Awaited<ReturnType<typeof getOrderSummary>>>;

const paymentLabel: Record<OrderStatus, string> = {
  paid: "Paid",
  processing: "Processing",
  pending: "Awaiting confirmation",
  failed: "Failed, not charged",
  expired: "Not charged",
  canceled: "Not charged",
};

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long" });

// Email and address are only known once Stripe's webhook has recorded the
// completed checkout, so these rows fill in as the order is confirmed.
function OrderDetails({ order }: { order: Order }) {
  const address = order.shipping?.address;
  const addressLines = address
    ? [
        order.shipping?.name,
        address.line1,
        address.line2,
        [address.city, address.state, address.postal_code]
          .filter(Boolean)
          .join(", "),
        address.country === "US" ? "United States" : address.country,
      ].filter(Boolean)
    : [];

  return (
    <section aria-labelledby="order-details" className="mt-12">
      <h2 id="order-details" className="type-label">
        Order details
      </h2>
      <dl className="mt-4 grid gap-x-10 gap-y-6 border-t pt-6 sm:grid-cols-2">
        <DetailRow label="Order date">
          <time dateTime={order.createdAt.toISOString()}>
            {dateFormat.format(order.createdAt)}
          </time>
        </DetailRow>
        <DetailRow label="Payment">
          {order.needsReview && order.status !== "paid"
            ? "Under review"
            : paymentLabel[order.status]}
        </DetailRow>
        {order.email && <DetailRow label="Contact">{order.email}</DetailRow>}
        {addressLines.length > 0 && (
          <DetailRow label="Shipping to">
            <address className="not-italic">
              {addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
          </DetailRow>
        )}
      </dl>
    </section>
  );
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="type-eyebrow text-muted">{label}</dt>
      <dd className="type-body break-words">{children}</dd>
    </div>
  );
}

function NotFound() {
  return (
    <>
      <CircleAlert
        className="size-8 text-muted"
        strokeWidth={1.25}
        aria-hidden
      />
      <h1 className="mt-6 type-headline">Order not found</h1>
      <p className="mt-4 type-body text-muted">
        We couldn&apos;t find that checkout. If you were charged, your receipt
        email has the details.
      </p>
      <ButtonLink href="/cart" variant="secondary" className="mt-8">
        Back to bag
      </ButtonLink>
    </>
  );
}

function ConfirmationSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading your order"
      className="animate-pulse"
    >
      <div className="size-8 bg-surface" />
      <div className="mt-6 h-3 w-24 bg-surface" />
      <div className="mt-3 h-[var(--text-headline)] w-3/4 bg-surface" />
      <div className="mt-4 h-4 w-full bg-surface" />
      <div className="mt-12 h-32 bg-surface" />
    </div>
  );
}
