import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/layout/container";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";

/** Footer for public pages. */
export function SiteFooter() {
  return (
    <footer className="border-t">
      <Container className="flex flex-col gap-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="hidden sm:inline">{siteConfig.tagline}</span>
        </div>
        <nav aria-label="Footer" className="flex items-center gap-4">
          <Link href={routes.help} className="hover:text-foreground">
            Help
          </Link>
          <Link href={routes.login} className="hover:text-foreground">
            Sign in
          </Link>
        </nav>
      </Container>
    </footer>
  );
}
