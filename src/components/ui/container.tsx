import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Centered max-width wrapper with responsive gutters (`container-site`). */
export function Container({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("container-site", className)} {...props} />;
}

/** Page section with the standard vertical rhythm (`section-y`). */
export function Section({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("section-y", className)} {...props} />;
}
