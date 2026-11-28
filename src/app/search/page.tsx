import type { Metadata } from "next";
import Form from "next/form";
import { Search } from "lucide-react";
import { Suspense } from "react";

import { ProductCard } from "@/components/product/product-card";
import { ButtonLink } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/container";
import { normalizeSearchQuery, searchProducts } from "@/db/queries";

export const metadata: Metadata = {
  title: "Search",
  // Result pages for arbitrary queries shouldn't be indexed.
  robots: { index: false, follow: true },
};

// The heading is prerendered; ?q= is request data, so the form value and the
// results stream in under Suspense (same pattern as /products).
export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Section>
      <Container>
        <p className="type-eyebrow text-muted">Search</p>
        <h1 className="mt-3 type-headline">Find a piece</h1>
        <Suspense fallback={<SearchForm />}>
          <SearchResults searchParams={searchParams} />
        </Suspense>
      </Container>
    </Section>
  );
}

async function SearchResults({
  searchParams,
}: Pick<PageProps<"/search">, "searchParams">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? normalizeSearchQuery(q) : "";
  const products = query ? await searchProducts(query) : [];

  return (
    <>
      {/* key resets the uncontrolled input when the query changes. */}
      <SearchForm key={query} defaultValue={query} />

      {!query ? (
        <p className="type-caption">
          Search by name, material or category, e.g. “leather” or “bags”.
        </p>
      ) : products.length > 0 ? (
        <>
          <p className="mb-10 type-caption md:mb-14" role="status">
            {products.length} {products.length === 1 ? "result" : "results"} for
            “{query}”
          </p>
          <div className="grid-products">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-start gap-6">
          <p className="type-caption" role="status">
            No products match “{query}”. Check the spelling or try a broader
            term.
          </p>
          <ButtonLink href="/products" variant="secondary">
            Shop all
          </ButtonLink>
        </div>
      )}
    </>
  );
}

function SearchForm({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <Form
      action="/search"
      role="search"
      className="mt-8 mb-6 flex max-w-prose items-center gap-3 border-b border-border-strong md:mb-8"
    >
      <Search
        className="size-5 shrink-0 text-muted"
        strokeWidth={1.25}
        aria-hidden
      />
      <label htmlFor="search-q" className="sr-only">
        Search products
      </label>
      <input
        id="search-q"
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder="Search products"
        maxLength={100}
        autoComplete="off"
        enterKeyHint="search"
        className="h-14 min-w-0 flex-1 bg-transparent type-title outline-none placeholder:text-muted"
      />
      <button type="submit" className="link-reveal type-label">
        Search
      </button>
    </Form>
  );
}
