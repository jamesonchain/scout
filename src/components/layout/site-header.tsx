import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/layout/container";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ChristmasLights } from "@/components/seasonal/christmas-lights";
import { SnowToggle } from "@/components/seasonal/snow-toggle";
import { MobileNav } from "@/components/marketing/mobile-nav";
import { NavLinks } from "@/components/marketing/nav-links";
import { SiteAccount } from "@/components/marketing/site-account";
import { MAIN_NAV } from "@/config/marketing";
import { routes } from "@/config/routes";

/** Header for public pages: main navigation, theme, and sign in and the free trial (or the dashboard, when signed in). */
export function SiteHeader() {
  return (
    <header data-site-header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:ring-3 focus:ring-ring/50"
      >
        Skip to content
      </a>
      <ChristmasLights className="hidden md:block" />
      <Container className="relative flex h-14 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href={routes.home}
            aria-label="Scout home"
            className="inline-flex min-h-11 min-w-11 items-center rounded-md md:min-h-0 md:min-w-0 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Logo size={22} festive className="hidden sm:inline-block" />
            <Logo variant="mark" size={30} festive className="sm:hidden" />
          </Link>
          <nav aria-label="Main" className="hidden md:block">
            <NavLinks links={MAIN_NAV} />
          </nav>
        </div>
        <div className="flex items-center gap-1">
          <SnowToggle className="hidden md:inline-flex" />
          <div className="hidden md:block">
            <ThemeToggle />
          </div>
          <SiteAccount variant="header" />
          <SiteAccount variant="mobile-header" />
          <MobileNav links={MAIN_NAV} />
        </div>
      </Container>
    </header>
  );
}
