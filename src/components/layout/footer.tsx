import { siteConfig } from "@/config/site";

// Cached so the footer can be prerendered (Cache Components is enabled).
async function getCurrentYear() {
  "use cache";
  return new Date().getFullYear();
}

export async function Footer() {
  const year = await getCurrentYear();

  return (
    <footer className="border-t">
      <div className="container-site flex flex-col gap-2 py-10 md:flex-row md:items-center md:justify-between">
        <span className="type-label">{siteConfig.name}</span>
        <span className="type-caption">&copy; {year}</span>
      </div>
    </footer>
  );
}
