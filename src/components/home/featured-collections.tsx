import Image from "next/image";
import Link from "next/link";

import { SectionHeading } from "@/components/home/section-heading";
import { Container } from "@/components/ui/container";
import { featuredCollections } from "@/data/home";

// Edge-to-edge editorial tiles with the label set on the image.
// Mobile: swipeable row inside the gutters. md+: full-bleed three-up.
export function FeaturedCollections() {
  return (
    <section className="section-y">
      <Container>
        <SectionHeading title="The Collections" />
      </Container>

      <div className="flex snap-x snap-mandatory scroll-px-gutter scrollbar-none gap-0.5 overflow-x-auto px-gutter md:grid md:grid-cols-3 md:overflow-visible md:px-0">
        {featuredCollections.map((collection) => (
          <Link
            key={collection.slug}
            href={collection.href}
            className="group relative w-[82%] shrink-0 snap-start text-background md:w-auto"
          >
            <div className="media-frame aspect-editorial">
              <Image
                src={collection.image}
                alt=""
                fill
                sizes="(min-width: 48rem) 33vw, 82vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-transparent" />
            </div>
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 p-6 text-center md:p-8">
              <h3 className="type-headline">{collection.title}</h3>
              <span className="link-reveal type-label">Shop now</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
