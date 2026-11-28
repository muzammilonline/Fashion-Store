// The only module UI code should import for catalogue data. Every query is
// cached ("use cache") so pages can be prerendered with Cache Components, and
// tagged so a future write path can invalidate it with updateTag().

import { asc, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/db";
import { categories, products } from "@/db/schema";
import type { Category, Product } from "@/types";

const productColumns = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  description: products.description,
  price: products.priceCents,
  images: products.images,
  isNew: products.isNew,
  stockQuantity: products.stockQuantity,
  categorySlug: categories.slug,
  categoryName: categories.name,
};

type ProductQueryRow = Awaited<ReturnType<typeof selectProducts>>[number];

function toProduct({
  categorySlug,
  categoryName,
  ...rest
}: ProductQueryRow): Product {
  return { ...rest, category: { slug: categorySlug, name: categoryName } };
}

function selectProducts() {
  return db
    .select(productColumns)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id));
}

export async function getNewArrivals(limit = 8): Promise<Product[]> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");

  const rows = await selectProducts()
    .orderBy(desc(products.createdAt), asc(products.id))
    .limit(limit);
  return rows.map(toProduct);
}

export async function getProducts({
  categorySlug,
}: { categorySlug?: string } = {}): Promise<Product[]> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");

  const query = selectProducts();
  const rows = await (
    categorySlug ? query.where(eq(categories.slug, categorySlug)) : query
  ).orderBy(desc(products.createdAt), asc(products.id));
  return rows.map(toProduct);
}

const MAX_QUERY_LENGTH = 100;
const MAX_QUERY_TERMS = 8;

/** Lowercase, strip accents, collapse whitespace, cap length. */
export function normalizeSearchQuery(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_QUERY_LENGTH);
}

/**
 * Search name, description and category. Every term must match somewhere
 * (a trailing plural "s" is optional); products matching more terms in their
 * name rank first.
 *
 * Deliberately not "use cache": queries are free-form user input, so caching
 * per query would grow the cache without bound. It filters the cached
 * catalogue in memory instead, which suits a catalogue of this size. Move
 * this to a database query (Postgres full-text search) once it grows to
 * thousands of products.
 */
export async function searchProducts(query: string): Promise<Product[]> {
  const terms = normalizeSearchQuery(query)
    .split(" ")
    .filter(Boolean)
    .slice(0, MAX_QUERY_TERMS);
  if (terms.length === 0) return [];

  const matches = (text: string, term: string) =>
    text.includes(term) ||
    (term.length > 3 && term.endsWith("s") && text.includes(term.slice(0, -1)));

  const scored = (await getProducts()).flatMap((product) => {
    const name = normalizeSearchQuery(product.name);
    const haystack = normalizeSearchQuery(
      [
        product.name,
        product.description,
        product.category.name,
        product.category.slug,
      ].join(" "),
    );
    if (!terms.every((term) => matches(haystack, term))) return [];
    const score = terms.filter((term) => matches(name, term)).length;
    return [{ product, score }];
  });

  return scored.sort((a, b) => b.score - a.score).map(({ product }) => product);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheTag("categories");
  cacheLife("hours");

  return db
    .select({ slug: categories.slug, name: categories.name })
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}
