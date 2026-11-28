import Image from "next/image";

import { ButtonLink } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/container";
import { featuredStory } from "@/data/home";

// Asymmetric editorial block: image takes the larger share of a 12-column
// grid, the story sits in a narrow column with room around it.
export function FeaturedStory() {
  return (
    <Section className="bg-surface">
      <Container className="grid items-center gap-10 md:grid-cols-12 md:gap-8">
        <div className="media-frame aspect-product md:col-span-7 xl:col-span-5 xl:col-start-2">
          <Image
            src={featuredStory.image}
            alt={featuredStory.imageAlt}
            fill
            sizes="(min-width: 80rem) 42vw, (min-width: 48rem) 58vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col items-start gap-5 md:col-span-5 md:pl-6 xl:col-span-4 xl:col-start-8 xl:pl-0">
          <p className="type-eyebrow text-muted">{featuredStory.eyebrow}</p>
          <h2 className="type-headline">{featuredStory.title}</h2>
          <p className="max-w-sm text-muted">{featuredStory.body}</p>
          <ButtonLink
            href={featuredStory.href}
            variant="ghost"
            className="mt-2"
          >
            Discover the craft
          </ButtonLink>
        </div>
      </Container>
    </Section>
  );
}
