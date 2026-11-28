import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind class names, resolving conflicts (e.g. `px-2` vs `px-4`). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a price stored in minor units (cents) as a currency string.
 * Whole amounts drop the decimals ("$2,890"); others keep them ("$19.50").
 */
export function formatPrice(amountInCents: number, currency = "USD") {
  const fractionDigits = amountInCents % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amountInCents / 100);
}
