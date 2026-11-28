import Image from "next/image";

import { ButtonLink } from "@/components/ui/button";
import { campaign } from "@/data/home";

// Full-bleed image band with centered overlay copy.
export function CampaignBanner() {
  return (
    <section className="relative flex aspect-4/5 items-center justify-center overflow-hidden bg-foreground text-background md:aspect-21/9">
      <Image
        src={campaign.image}
        alt={campaign.imageAlt}
        fill
        sizes="100vw"
        className="object-cover object-[50%_35%]"
      />
      <div className="absolute inset-0 bg-black/35" />
      <div className="relative flex flex-col items-center gap-5 px-gutter text-center">
        <p className="type-eyebrow">{campaign.eyebrow}</p>
        <h2 className="type-display">{campaign.title}</h2>
        <ButtonLink href={campaign.href} variant="inverse" className="mt-3">
          Shop tailoring
        </ButtonLink>
      </div>
    </section>
  );
}
