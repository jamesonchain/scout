import { Snowflake } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/layout/container";
import { MERCHANT_OF_RECORD } from "@/config/billing";
import { FOOTER_NAV } from "@/config/marketing";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";

/** Footer for public pages: product, audience, resource and legal links. */
export function SiteFooter() {
  return (
    <footer className="border-t">
      <Container className="grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.2fr_2fr]">
        <div className="flex max-w-xs flex-col gap-4">
          <Link
            href={routes.home}
            aria-label="Scout home"
            className="w-fit rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Logo size={22} />
          </Link>
          <p className="text-sm text-muted-foreground text-pretty">{siteConfig.tagline}</p>
          <a
            href={`mailto:${siteConfig.supportEmail}`}
            className="w-fit text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {siteConfig.supportEmail}
          </a>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {FOOTER_NAV.map((column) => (
            <div key={column.title} className="flex flex-col gap-3">
              <h2 className="text-sm font-medium">{column.title}</h2>
              <ul className="flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground max-md:flex max-md:min-h-12 max-md:items-center">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </Container>
      <Container>
        <div className="flex flex-col gap-2 border-t py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>Payments are processed by {MERCHANT_OF_RECORD}, our merchant of record.</p>
          <p className="season-off">Built for freelancers and small agencies.</p>
          <p className="season-only inline-flex items-center gap-1.5">
            <Snowflake className="size-3.5 text-sky-600 dark:text-sky-300" aria-hidden="true" />
            Happy holidays from Lagos
          </p>
        </div>
      </Container>
    </footer>
  );
}
