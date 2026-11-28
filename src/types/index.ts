// Shared UI-layer types. Product and Category match the shapes returned by
// src/db/queries.ts; the database schema itself lives in src/db/schema.ts.

export type Category = {
  slug: string;
  name: string;
};

export type Product = {
  id: number;
  slug: string;
  name: string;
  description: string;
  /** Price in minor units (cents). */
  price: number;
  category: Category;
  images: string[];
  isNew: boolean;
  stockQuantity: number;
};

export type Collection = {
  slug: string;
  title: string;
  description: string;
  image: string;
  href: string;
};
