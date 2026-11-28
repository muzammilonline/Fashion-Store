import { ButtonLink } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/container";

export default function NotFound() {
  return (
    <Section>
      <Container className="flex flex-col items-start gap-6">
        <h1 className="type-headline">Page not found</h1>
        <ButtonLink href="/" variant="secondary">
          Back to home
        </ButtonLink>
      </Container>
    </Section>
  );
}
