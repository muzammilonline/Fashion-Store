import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { ProductCard } from "@/components/product/product-card";
import { Container, Section } from "@/components/ui/container";
import { getCategories, getProducts } from "@/db/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shop",
};

// The shell is prerendered; the listing depends on ?category= (request data)
// so it streams in under Suspense. The queries themselves are cached.
export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <Section>
      <Container>
        <p className="type-eyebrow text-muted">Collection</p>
        <Suspense fallback={<ListingFallback />}>
          <ProductListing searchParams={searchParams} />
        </Suspense>
      </Container>
    </Section>
  );
}

async function ProductListing({
  searchParams,
}: Pick<PageProps<"/products">, "searchParams">) {
  const { category } = await searchParams;
  const categorySlug = typeof category === "string" ? category : undefined;

  // Only known slugs reach the cached product query. Passing raw ?category=
  // through would create a new cache entry (and a DB query) for every
  // arbitrary string a visitor or bot sends.
  const categories = await getCategories();
  const active = categories.find((c) => c.slug === categorySlug);
  const products =
    categorySlug && !active
      ? []
      : await getProducts({ categorySlug: active?.slug });

  return (
    <>
      <h1 className="mt-3 type-headline">{active?.name ?? "Shop"}</h1>

      <nav aria-label="Categories" className="mt-8 mb-10 md:mb-14">
        <ul className="flex flex-wrap gap-x-6 gap-y-3">
          <li>
            <FilterLink href="/products" current={!categorySlug}>
              All
            </FilterLink>
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <FilterLink
                href={`/products?category=${c.slug}`}
                current={c.slug === categorySlug}
              >
                {c.name}
              </FilterLink>
            </li>
          ))}
        </ul>
      </nav>

      {products.length > 0 ? (
        <div className="grid-products">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <p className="type-caption">No products found.</p>
      )}
    </>
  );
}

function FilterLink({
  href,
  current,
  children,
}: {
  href: string;
  current: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn("link-reveal type-label", !current && "text-muted")}
    >
      {children}
    </Link>
  );
}

function ListingFallback() {
  return (
    <>
      <h1 className="mt-3 type-headline">Shop</h1>
      <p className="mt-8 type-caption">Loading products…</p>
    </>
  );
}
