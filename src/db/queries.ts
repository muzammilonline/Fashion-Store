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

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheTag("categories");
  cacheLife("hours");

  return db
    .select({ slug: categories.slug, name: categories.name })
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}
