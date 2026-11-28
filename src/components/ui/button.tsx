import Link from "next/link";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

// Styles live in globals.css (`btn`, `btn-*`). These components only map
// props to those classes so buttons and button-styled links stay identical.

const variants = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  inverse: "btn-inverse",
  "outline-inverse": "btn-outline-inverse",
  ghost: "btn-ghost",
} as const;

const sizes = {
  md: "",
  sm: "btn-sm",
} as const;

type ButtonStyleProps = {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: ButtonStyleProps & { className?: string }) {
  return cn("btn", variants[variant], sizes[size], className);
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ButtonStyleProps & ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, className })}
      {...props}
    />
  );
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ButtonStyleProps & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClasses({ variant, size, className })} {...props} />
  );
}
