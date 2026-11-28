import Image from "next/image";
import Link from "next/link";

import { AddToBag } from "@/components/product/add-to-bag";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types";

// Product detail pages don't exist yet, so cards link to the listing.
// Text aligns flush with the image edge; "New" follows the price (not
// right-aligned, which collides with the next card in tight mobile columns).
// The add-to-bag form sits outside the link (no buttons inside anchors).
export function ProductCard({ product }: { product: Product }) {
  return (
    <div className="flex flex-col gap-4">
      <ProductCardLink product={product} />
      <AddToBag productId={product.id} soldOut={product.stockQuantity === 0} />
    </div>
  );
}

function ProductCardLink({ product }: { product: Product }) {
  return (
    <Link href="/products" className="group flex flex-col gap-4">
      <div className="media-frame aspect-product">
        <Image
          src={product.images[0]}
          alt={product.name}
          fill
          sizes="(min-width: 80rem) 25vw, (min-width: 48rem) 33vw, 50vw"
          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-col gap-1">
        {/* Reserve two lines on narrow columns so prices align across a row. */}
        <h3 className="line-clamp-2 min-h-[2lh] type-body md:min-h-0">
          {product.name}
        </h3>
        <div className="flex items-baseline gap-3">
          <p className="type-price text-muted">{formatPrice(product.price)}</p>
          {product.stockQuantity === 0 ? (
            <span className="type-eyebrow text-muted">Sold out</span>
          ) : (
            product.isNew && <span className="type-eyebrow">New</span>
          )}
        </div>
      </div>
    </Link>
  );
}
