// Editorial content for the homepage. Sample copy and Unsplash imagery.

import { unsplash } from "@/lib/images";
import type { Collection } from "@/types";

export const hero = {
  eyebrow: "Autumn / Winter",
  title: "The Quiet Season",
  description:
    "Soft tailoring, sculpted leather and a palette drawn from city stone.",
  image: unsplash("1539109136881-3be0616acf4b"),
  imageAlt:
    "Woman in a pale blue coat carrying a pink leather bag in a city square",
};

export const featuredCollections: Collection[] = [
  {
    slug: "women",
    title: "Women",
    description: "Romantic volumes and fluid silhouettes.",
    image: unsplash("1581044777550-4cfa60707c03"),
    href: "/products?category=women",
  },
  {
    slug: "men",
    title: "Men",
    description: "Leather outerwear and modern tailoring.",
    image: unsplash("1487222477894-8943e31ef7b2"),
    href: "/products?category=men",
  },
  {
    slug: "bags",
    title: "Handbags",
    description: "Top handles, totes and woven leather.",
    image: unsplash("1590874103328-eac38a683ce7"),
    href: "/products?category=bags",
  },
];

export const featuredStory = {
  eyebrow: "The Atelier",
  title: "Made Slowly, Meant to Last",
  body: "Every piece begins with a material: undyed wool, vegetable-tanned leather, cashmere spun to order. We work in small runs so each garment is finished by hand.",
  image: unsplash("1558769132-cb1aea458c5e"),
  imageAlt: "Neutral knitwear hanging on a wooden rail",
  href: "/products",
};

export const campaign = {
  eyebrow: "Men's Tailoring",
  title: "Sharp Lines",
  image: unsplash("1507679799987-c73779587ccf"),
  imageAlt: "Man buttoning a navy suit jacket",
  href: "/products?category=men",
};

export const services = [
  {
    title: "Complimentary Shipping",
    body: "Free express delivery on all orders.",
  },
  {
    title: "Easy Returns",
    body: "Return or exchange within 30 days.",
  },
  {
    title: "Signature Packaging",
    body: "Every order arrives gift-ready.",
  },
  {
    title: "Client Services",
    body: "Our advisors are here to help, every day.",
  },
] as const;
