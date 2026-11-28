import { CampaignBanner } from "@/components/home/campaign-banner";
import { FeaturedCollections } from "@/components/home/featured-collections";
import { FeaturedStory } from "@/components/home/featured-story";
import { Hero } from "@/components/home/hero";
import { NewArrivals } from "@/components/home/new-arrivals";
import { Services } from "@/components/home/services";

// Rhythm alternates image-led and product-led sections so no two full-bleed
// image blocks sit back to back.
export default function HomePage() {
  return (
    <>
      <Hero />
      <NewArrivals />
      <CampaignBanner />
      <FeaturedCollections />
      <FeaturedStory />
      <Services />
    </>
  );
}
