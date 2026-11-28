import Image from "next/image";

import { ButtonLink } from "@/components/ui/button";
import { hero } from "@/data/home";

export function Hero() {
  return (
    <section className="relative flex min-h-[calc(100svh-var(--header-height))] items-end overflow-hidden bg-foreground text-background">
      <Image
        src={hero.image}
        alt={hero.imageAlt}
        fill
        preload
        sizes="100vw"
        className="object-cover object-[50%_30%]"
      />
      {/* Bottom-up scrim on mobile (centered copy over the subject);
          left-to-right on desktop where the copy sits bottom-left. */}
      <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent md:bg-linear-to-tr md:from-black/65 md:via-black/15" />

      <div className="relative container-site flex flex-col items-center gap-4 pb-12 text-center md:items-start md:gap-5 md:pb-20 md:text-left">
        <p className="type-eyebrow">{hero.eyebrow}</p>
        <h1 className="max-w-[12ch] type-display">{hero.title}</h1>
        <p className="max-w-sm text-background/85">{hero.description}</p>
        <ButtonLink
          href="/products"
          variant="inverse"
          className="mt-4 w-full sm:w-auto"
        >
          Discover the collection
        </ButtonLink>
      </div>
    </section>
  );
}
