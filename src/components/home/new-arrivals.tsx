import { SectionHeading } from "@/components/home/section-heading";
import { ProductCard } from "@/components/product/product-card";
import { ButtonLink } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/container";
import { getNewArrivals } from "@/db/queries";

export async function NewArrivals() {
  const products = await getNewArrivals();

  return (
    <Section>
      <Container>
        <SectionHeading title="New Arrivals" />
        {/* 8 fills 2- and 4-column rows; show 6 in the 3-column range. */}
        <div className="grid-products md:max-xl:[&>:nth-child(n+7)]:hidden">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
        <div className="mt-12 flex justify-center md:mt-16">
          <ButtonLink
            href="/new-arrivals"
            variant="secondary"
            className="w-full sm:w-auto"
          >
            View all new arrivals
          </ButtonLink>
        </div>
      </Container>
    </Section>
  );
}
