import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Suspense, type ReactNode } from "react";

import {
  CheckoutButton,
  QuantityStepper,
  RemoveButton,
  SetQuantityButton,
} from "@/components/cart/cart-controls";
import { ButtonLink } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/container";
import { Notice } from "@/components/ui/notice";
import { getProducts } from "@/db/queries";
import { MAX_QTY_PER_LINE, readCart } from "@/lib/cart";
import { RESERVATION_MINUTES } from "@/lib/orders";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types";

export const metadata: Metadata = {
  title: "Bag",
  robots: { index: false, follow: true },
};

// The cart is per-visitor (cookie), so it renders at request time under
// Suspense. Prices shown here come from the cached catalogue and are only a
// preview; checkout re-reads them from the database.
export default function CartPage({ searchParams }: PageProps<"/cart">) {
  return (
    <Section>
      <Container>
        <p className="type-eyebrow text-muted">Shopping bag</p>
        <Suspense fallback={<CartSkeleton />}>
          <CartContents searchParams={searchParams} />
        </Suspense>
      </Container>
    </Section>
  );
}

type Line = { product: Product; quantity: number };

async function CartContents({
  searchParams,
}: Pick<PageProps<"/cart">, "searchParams">) {
  const { error, canceled } = await searchParams;
  const [cart, catalogue] = await Promise.all([readCart(), getProducts()]);
  const byId = new Map(catalogue.map((p) => [p.id, p]));
  const lines: Line[] = cart.flatMap((line) => {
    const product = byId.get(line.productId);
    return product ? [{ product, quantity: line.quantity }] : [];
  });

  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);
  const subtotal = lines.reduce(
    (sum, l) => sum + l.product.price * l.quantity,
    0,
  );
  const blocked = lines.some((l) => l.product.stockQuantity < l.quantity);

  return (
    <>
      <h1 className="mt-3 type-headline">
        Bag
        {itemCount > 0 && (
          <span className="ml-3 align-middle type-caption normal-case">
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </span>
        )}
      </h1>

      <CartNotice
        error={typeof error === "string" ? error : undefined}
        canceled={canceled !== undefined}
      />

      {lines.length === 0 ? (
        <EmptyBag />
      ) : (
        <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,1fr)_18rem] md:gap-12 xl:mt-14 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-20">
          <ul className="divide-y border-y">
            {lines.map((line) => (
              <CartLine key={line.product.id} {...line} />
            ))}
          </ul>

          <OrderSummary
            itemCount={itemCount}
            subtotal={subtotal}
            blocked={blocked}
          />
        </div>
      )}
    </>
  );
}

function CartNotice({
  error,
  canceled,
}: {
  error?: string;
  canceled: boolean;
}) {
  const className = "mt-8 max-w-2xl";
  if (error === "stock") {
    return (
      <Notice
        tone="danger"
        title="Some items just sold out"
        className={className}
      >
        Availability changed while you were shopping. We&apos;ve marked the
        affected items below; adjust them to continue.
      </Notice>
    );
  }
  if (error === "payment") {
    return (
      <Notice
        tone="danger"
        title="Checkout couldn't start"
        className={className}
      >
        Nothing was charged and your items are still in your bag. Please try
        again in a moment.
      </Notice>
    );
  }
  if (canceled) {
    return (
      <Notice title="Checkout canceled" className={className}>
        You haven&apos;t been charged. Your bag is saved, so you can check out
        whenever you&apos;re ready.
      </Notice>
    );
  }
  return null;
}

function CartLine({ product, quantity }: Line) {
  const stock = product.stockQuantity;
  const max = Math.min(Math.max(stock, 1), MAX_QTY_PER_LINE);
  const soldOut = stock === 0;
  const shortfall = stock < quantity;

  return (
    <li className="flex gap-4 py-6 md:gap-6">
      <Link
        href="/products"
        className="media-frame aspect-product w-24 shrink-0 md:w-32"
        tabIndex={-1}
        aria-hidden
      >
        <Image
          src={product.images[0]}
          alt=""
          fill
          sizes="(min-width: 48rem) 8rem, 6rem"
          className="object-cover"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="type-eyebrow text-muted">{product.category.name}</p>
            <h2 className="mt-1 type-body">{product.name}</h2>
          </div>
          <p className="shrink-0 type-price">
            {formatPrice(product.price * quantity)}
          </p>
        </div>
        {quantity > 1 && (
          <p className="type-caption">{formatPrice(product.price)} each</p>
        )}

        {shortfall && (
          <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="type-caption text-danger">
              {soldOut
                ? "Sold out. Remove it to continue."
                : `Only ${stock} left.`}
            </p>
            {!soldOut && (
              <SetQuantityButton productId={product.id} quantity={stock}>
                {`Reduce to ${stock}`}
              </SetQuantityButton>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center gap-6 pt-4">
          {!soldOut && (
            <QuantityStepper
              productId={product.id}
              productName={product.name}
              quantity={quantity}
              max={max}
            />
          )}
          <RemoveButton productId={product.id} productName={product.name} />
        </div>
      </div>
    </li>
  );
}

function OrderSummary({
  itemCount,
  subtotal,
  blocked,
}: {
  itemCount: number;
  subtotal: number;
  blocked: boolean;
}) {
  return (
    <aside
      aria-labelledby="order-summary"
      className="flex flex-col gap-6 md:sticky md:top-[calc(var(--header-height)+1.5rem)] md:self-start"
    >
      <h2 id="order-summary" className="type-label">
        Order summary
      </h2>

      <dl className="flex flex-col gap-3 border-t pt-6">
        <SummaryRow
          label={`Subtotal (${itemCount} ${itemCount === 1 ? "item" : "items"})`}
        >
          {formatPrice(subtotal)}
        </SummaryRow>
        <SummaryRow label="Shipping">Free</SummaryRow>
        <SummaryRow label="Total" strong>
          {formatPrice(subtotal)}
        </SummaryRow>
      </dl>

      <div className="flex flex-col gap-3">
        <CheckoutButton disabled={blocked} />
        {blocked && (
          <p className="type-caption text-danger" role="status">
            Some items aren&apos;t available in the quantity in your bag. Adjust
            them to check out.
          </p>
        )}
        <p className="type-caption">
          You&apos;ll pay on Stripe&apos;s secure checkout page. Your items are
          held for {RESERVATION_MINUTES} minutes once you start, and the final
          total is confirmed there.
        </p>
      </div>

      <Link href="/products" className="self-start type-label link">
        Continue shopping
      </Link>
    </aside>
  );
}

function SummaryRow({
  label,
  strong,
  children,
}: {
  label: string;
  strong?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={
        strong
          ? "mt-3 flex justify-between gap-4 border-t pt-6"
          : "flex justify-between gap-4"
      }
    >
      <dt className={strong ? "type-label" : "type-body text-muted"}>
        {label}
      </dt>
      <dd className={strong ? "type-price font-medium" : "type-price"}>
        {children}
      </dd>
    </div>
  );
}

function EmptyBag() {
  return (
    <div className="mt-10 flex flex-col items-start gap-6 border-t pt-10 xl:mt-14">
      <ShoppingBag
        className="size-8 text-muted"
        strokeWidth={1.25}
        aria-hidden
      />
      <div className="flex flex-col gap-2">
        <p className="type-title">Your bag is empty</p>
        <p className="type-body text-muted">Pieces you add will appear here.</p>
      </div>
      <ButtonLink href="/products">Shop the collection</ButtonLink>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading bag">
      <div className="mt-3 h-[var(--text-headline)] w-32 bg-surface" />
      <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,1fr)_18rem] md:gap-12 xl:mt-14 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-20">
        <div className="divide-y border-y">
          {[0, 1].map((i) => (
            <div key={i} className="flex animate-pulse gap-4 py-6 md:gap-6">
              <div className="aspect-product w-24 bg-surface md:w-32" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="h-3 w-20 bg-surface" />
                <div className="h-4 w-1/2 bg-surface" />
              </div>
            </div>
          ))}
        </div>
        <div className="flex animate-pulse flex-col gap-4">
          <div className="h-3 w-28 bg-surface" />
          <div className="h-28 bg-surface" />
          <div className="h-12 bg-surface" />
        </div>
      </div>
    </div>
  );
}
