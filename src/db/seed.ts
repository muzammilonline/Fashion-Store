// Seeds the catalogue with the sample data the UI was built against.
// Idempotent: rows are upserted on `slug`, so re-running updates in place.
// Run with `pnpm db:seed` after `pnpm db:migrate`.
//
// Builds its own client rather than importing src/db/index.ts, which is
// `server-only` and can't be loaded outside Next.

import { neon } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";

import { unsplash } from "../lib/images";
import { loadEnv, missingDatabaseUrlMessage } from "./load-env";
import * as schema from "./schema";
import { categories, products } from "./schema";

const seedCategories = [
  { slug: "women", name: "Women", sortOrder: 1 },
  { slug: "men", name: "Men", sortOrder: 2 },
  { slug: "bags", name: "Bags", sortOrder: 3 },
  { slug: "shoes", name: "Shoes", sortOrder: 4 },
  { slug: "accessories", name: "Accessories", sortOrder: 5 },
] satisfies (typeof categories.$inferInsert)[];

// Listed newest first: New Arrivals orders by created_at desc, so the seed
// stamps each row a minute earlier than the one before it.
const seedProducts = [
  {
    slug: "structured-top-handle-bag",
    name: "Structured Top Handle Bag",
    description: "Smooth calf leather with a polished turn-lock closure.",
    priceCents: 289000,
    category: "bags",
    images: [unsplash("1584917865442-de89df76afd3")],
    isNew: true,
    stockQuantity: 12,
  },
  {
    slug: "chevron-chain-shoulder-bag",
    name: "Chevron Chain Shoulder Bag",
    description: "Compact leather shoulder bag with a fine chain strap.",
    priceCents: 198000,
    category: "bags",
    images: [unsplash("1566150905458-1bf1fc113f0d")],
    isNew: true,
    stockQuantity: 8,
  },
  {
    slug: "floral-print-pump",
    name: "Floral Print Pump",
    description: "Pointed-toe satin pump with a 105mm stiletto heel.",
    priceCents: 112000,
    category: "shoes",
    images: [unsplash("1543163521-1bf539c55dd2")],
    isNew: false,
    stockQuantity: 0,
  },
  {
    slug: "round-metal-sunglasses",
    name: "Round Metal Sunglasses",
    description: "Thin gold-tone frame with green-tinted lenses.",
    priceCents: 54000,
    category: "accessories",
    images: [unsplash("1511499767150-a48a237f0083")],
    isNew: true,
    stockQuantity: 30,
  },
  {
    slug: "suede-bomber-jacket",
    name: "Suede Bomber Jacket",
    description: "Relaxed bomber in soft tan suede with ribbed trims.",
    priceCents: 420000,
    category: "men",
    images: [unsplash("1591047139829-d91aecb6caea")],
    isNew: false,
    stockQuantity: 4,
  },
  {
    slug: "leather-biker-jacket",
    name: "Leather Biker Jacket",
    description: "Classic asymmetric biker in supple black lambskin.",
    priceCents: 485000,
    category: "women",
    images: [unsplash("1551028719-00167b16eac5")],
    isNew: true,
    stockQuantity: 6,
  },
  {
    slug: "crochet-fringe-top",
    name: "Crochet Fringe Top",
    description: "Hand-finished cotton crochet with a fringed hem.",
    priceCents: 135000,
    category: "women",
    images: [unsplash("1434389677669-e08b4cac3105")],
    isNew: false,
    stockQuantity: 15,
  },
  {
    slug: "suede-brogue",
    name: "Suede Brogue",
    description: "Wingtip brogue in forest green suede on a leather sole.",
    priceCents: 98000,
    category: "shoes",
    images: [unsplash("1560343090-f0409e92791a")],
    isNew: false,
    stockQuantity: 10,
  },
];

async function main() {
  const databaseUrl = loadEnv();
  if (!databaseUrl) throw new Error(missingDatabaseUrlMessage);

  const db = drizzle(neon(databaseUrl), { schema });

  const insertedCategories = await db
    .insert(categories)
    .values(seedCategories)
    .onConflictDoUpdate({
      target: categories.slug,
      set: {
        name: sql`excluded.name`,
        sortOrder: sql`excluded.sort_order`,
      },
    })
    .returning({ id: categories.id, slug: categories.slug });

  const categoryIds = new Map(insertedCategories.map((c) => [c.slug, c.id]));

  const now = Date.now();
  const productRows = seedProducts.map(({ category, ...product }, index) => {
    const categoryId = categoryIds.get(category);
    if (categoryId === undefined) {
      throw new Error(`Unknown category "${category}" for ${product.slug}`);
    }
    return {
      ...product,
      categoryId,
      createdAt: new Date(now - index * 60_000),
    };
  });

  await db
    .insert(products)
    .values(productRows)
    .onConflictDoUpdate({
      target: products.slug,
      set: {
        categoryId: sql`excluded.category_id`,
        name: sql`excluded.name`,
        description: sql`excluded.description`,
        priceCents: sql`excluded.price_cents`,
        images: sql`excluded.images`,
        isNew: sql`excluded.is_new`,
        stockQuantity: sql`excluded.stock_quantity`,
        createdAt: sql`excluded.created_at`,
        updatedAt: sql`now()`,
      },
    });

  const [counts] = await db
    .execute<{ categories: number; products: number }>(
      sql`select (select count(*)::int from categories) as categories,
               (select count(*)::int from products) as products`,
    )
    .then((r) => r.rows);

  console.log(
    `Seeded: ${counts.categories} categories, ${counts.products} products.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
