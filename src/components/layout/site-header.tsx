import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/layout/container";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { MobileNav } from "@/components/marketing/mobile-nav";
import { NavLinks } from "@/components/marketing/nav-links";
import { Button } from "@/components/ui/button";
import { MAIN_NAV } from "@/config/marketing";
import { routes } from "@/config/routes";

/** Header for public pages: main navigation, theme, sign in and the free trial. */
export function SiteHeader() {
  return (
    <header data-site-header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:ring-3 focus:ring-ring/50"
      >
        Skip to content
      </a>
      <Container className="relative flex h-14 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href={routes.home}
            aria-label="Scout home"
            className="inline-flex min-h-11 min-w-11 items-center rounded-md md:min-h-0 md:min-w-0 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Logo size={22} className="hidden sm:inline-block" />
            <Logo variant="mark" size={30} className="sm:hidden" />
          </Link>
          <nav aria-label="Main" className="hidden md:block">
            <NavLinks links={MAIN_NAV} />
          </nav>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button asChild size="sm" variant="ghost" className="hidden md:inline-flex">
            <Link href={routes.login}>Sign in</Link>
          </Button>
          <Button asChild size="sm" variant="brand" className="hidden md:inline-flex">
            <Link href={routes.signup}>Start free</Link>
          </Button>
          <MobileNav links={MAIN_NAV} />
        </div>
      </Container>
    </header>
  );
}
