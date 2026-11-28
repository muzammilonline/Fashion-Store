import { CircleAlert, CircleCheck, Info } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

// Inline status message: a hairline box with an icon. Square and monochrome
// like the rest of the system; only the danger/success tones add colour.

const tones = {
  neutral: { icon: Info, className: "border-border-strong", role: "status" },
  danger: { icon: CircleAlert, className: "border-danger", role: "alert" },
  success: { icon: CircleCheck, className: "border-success", role: "status" },
} as const;

export function Notice({
  tone = "neutral",
  title,
  children,
  className,
}: {
  tone?: keyof typeof tones;
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  const { icon: Icon, className: toneClass, role } = tones[tone];
  return (
    <div
      role={role}
      className={cn("flex gap-3 border px-4 py-3", toneClass, className)}
    >
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          tone === "danger" && "text-danger",
          tone === "success" && "text-success",
        )}
        strokeWidth={1.25}
        aria-hidden
      />
      <div className="flex flex-col gap-1">
        <p className="type-label">{title}</p>
        {children && <div className="type-caption">{children}</div>}
      </div>
    </div>
  );
}
