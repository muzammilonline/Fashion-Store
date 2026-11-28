import type { Metadata } from "next";

import { ProductCard } from "@/components/product/product-card";
import { ButtonLink } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/container";
import { getNewArrivals } from "@/db/queries";

export const metadata: Metadata = {
  title: "New Arrivals",
};

// Newest products first. No request data is read, so the whole page is
// prerendered from the cached query (same freshness as the homepage section).
const PAGE_SIZE = 24;

export default async function NewArrivalsPage() {
  const products = await getNewArrivals(PAGE_SIZE);

  return (
    <Section>
      <Container>
        <p className="type-eyebrow text-muted">Just in</p>
        <h1 className="mt-3 type-headline">New Arrivals</h1>
        <p className="mt-8 mb-10 type-caption md:mb-14">
          The latest additions to the collection.
        </p>

        {products.length > 0 ? (
          <div className="grid-products">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="type-caption">No products found.</p>
        )}

        <div className="mt-12 flex justify-center md:mt-16">
          <ButtonLink
            href="/products"
            variant="secondary"
            className="w-full sm:w-auto"
          >
            Shop all
          </ButtonLink>
        </div>
      </Container>
    </Section>
  );
}
