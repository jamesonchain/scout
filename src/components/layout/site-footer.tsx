import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/layout/container";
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
            <Logo />
          </Link>
          <p className="text-sm text-muted-foreground text-pretty">{siteConfig.tagline}</p>
          <a
            href={`mailto:${siteConfig.supportEmail}`}
            className="w-fit text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {siteConfig.supportEmail}
          </a>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {FOOTER_NAV.map((column) => (
            <div key={column.title} className="flex flex-col gap-3">
              <h2 className="text-sm font-medium">{column.title}</h2>
              <ul className="flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </Container>
      <Container className="flex flex-col gap-2 border-t py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
        <p>Payments are processed by Polar, our merchant of record.</p>
        <p>
          <span className="num">{new Date().getFullYear()}</span> {siteConfig.name}
        </p>
      </Container>
    </footer>
  );
}
