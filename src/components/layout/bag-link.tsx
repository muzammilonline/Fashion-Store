import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Suspense } from "react";

import { readCart } from "@/lib/cart";

// The header is prerendered; only the item count reads the cart cookie, so
// it streams in under its own Suspense boundary.
export function BagLink() {
  return (
    <Link href="/cart" className="relative" aria-label="Shopping bag">
      <ShoppingBag className="size-5" strokeWidth={1.25} aria-hidden />
      <Suspense fallback={null}>
        <BagCount />
      </Suspense>
    </Link>
  );
}

async function BagCount() {
  const count = (await readCart()).reduce((sum, l) => sum + l.quantity, 0);
  if (count === 0) return null;
  return (
    <span className="absolute -top-1.5 -right-2 flex size-4 items-center justify-center rounded-full bg-foreground text-[0.625rem] leading-none text-background">
      {count}
      <span className="sr-only"> items</span>
    </span>
  );
}
