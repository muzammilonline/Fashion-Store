"use client";

import { useEffect } from "react";

import { clearCart } from "@/app/cart/actions";

// Cookies can't be changed while a Server Component renders, so the
// confirmation page empties the bag through a Server Action once mounted.
export function ClearCartOnMount() {
  useEffect(() => {
    void clearCart();
  }, []);
  return null;
}
