import Link from "next/link";
import { Search, ShoppingBag } from "lucide-react";

import { siteConfig } from "@/config/site";

// Three-column header: navigation left, centered wordmark, actions right.
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm">
      <div className="container-site grid h-header grid-cols-[1fr_auto_1fr] items-center">
        <nav aria-label="Primary" className="flex items-center gap-6">
          {siteConfig.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="link-reveal type-label"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Link
          href="/"
          className="text-lg font-semibold tracking-[0.3em] uppercase md:text-xl"
        >
          {siteConfig.name}
        </Link>

        <div className="flex items-center justify-end gap-5">
          <Link href="/search" aria-label="Search">
            <Search className="size-5" strokeWidth={1.25} aria-hidden />
          </Link>
          <ShoppingBag
            className="size-5"
            strokeWidth={1.25}
            aria-label="Shopping bag"
          />
        </div>
      </div>
    </header>
  );
}
