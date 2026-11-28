import { Container } from "@/components/ui/container";
import { services } from "@/data/home";

// Quiet service row: hairline-divided cells, no icons.
export function Services() {
  return (
    <section className="border-t">
      <Container>
        <ul className="grid grid-cols-2 lg:grid-cols-4 lg:divide-x">
          {services.map((service) => (
            <li
              key={service.title}
              className="flex flex-col gap-2 px-2 py-8 text-center md:py-12 lg:px-6"
            >
              <h3 className="type-label">{service.title}</h3>
              <p className="type-caption text-balance">{service.body}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
