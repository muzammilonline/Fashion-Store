import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  title: string;
  /** Optional kicker; use only when it adds context (a season, a story). */
  eyebrow?: string;
  className?: string;
};

// Centered and one step below the hero so imagery stays the loudest element.
export function SectionHeading({
  title,
  eyebrow,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "mb-10 flex flex-col items-center gap-3 text-center md:mb-14",
        className,
      )}
    >
      {eyebrow && <p className="type-eyebrow text-muted">{eyebrow}</p>}
      <h2 className="type-headline">{title}</h2>
    </div>
  );
}
