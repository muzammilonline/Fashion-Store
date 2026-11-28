import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/product/product-card";
import { ButtonLink } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/container";
import { getCategories, getProducts } from "@/db/queries";

// One prerendered page per category in the database. With Cache Components,
// generateStaticParams must return at least one entry, so an empty catalogue
// falls back to a placeholder that 404s.
export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.length > 0
    ? categories.map(({ slug }) => ({ slug }))
    : [{ slug: "__none__" }];
}

// Resolve against the known categories so arbitrary slugs never reach the
// product query (same rule as the ?category= filter on /products).
async function getCategory(slug: string) {
  const categories = await getCategories();
  return categories.find((c) => c.slug === slug);
}

export async function generateMetadata({
  params,
}: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const category = await getCategory((await params).slug);
  return { title: category?.name ?? "Collection" };
}

export default async function CollectionPage({
  params,
}: PageProps<"/collections/[slug]">) {
  const category = await getCategory((await params).slug);
  if (!category) notFound();

  const products = await getProducts({ categorySlug: category.slug });

  return (
    <Section>
      <Container>
        <p className="type-eyebrow text-muted">Collection</p>
        <h1 className="mt-3 type-headline">{category.name}</h1>
        <p className="mt-8 mb-10 type-caption md:mb-14">
          {products.length} {products.length === 1 ? "piece" : "pieces"}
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
