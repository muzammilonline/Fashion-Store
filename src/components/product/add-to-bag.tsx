"use client";

import { useActionState } from "react";

import { addToCart, type AddToCartState } from "@/app/cart/actions";
import { Button } from "@/components/ui/button";

// Sends only the product ID; quantity limits and stock are checked on the
// server, and prices are never sent from here.
export function AddToBag({
  productId,
  soldOut,
}: {
  productId: number;
  soldOut: boolean;
}) {
  const [state, formAction, pending] = useActionState<AddToCartState, FormData>(
    addToCart,
    { status: "idle" },
  );

  return (
    <form action={formAction}>
      <input type="hidden" name="productId" value={productId} />
      <Button
        type="submit"
        variant="secondary"
        size="sm"
        className="w-full"
        disabled={soldOut || pending}
      >
        {soldOut
          ? "Sold out"
          : pending
            ? "Adding…"
            : state.status === "added"
              ? "Added to bag"
              : state.status === "unavailable"
                ? "No more available"
                : "Add to bag"}
      </Button>
    </form>
  );
}
