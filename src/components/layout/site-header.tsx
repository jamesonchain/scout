import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/layout/container";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";

/** Header for public pages. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <Container className="flex h-14 items-center justify-between">
        <Link
          href="/"
          aria-label="Scout home"
          className="rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Logo />
        </Link>
        <nav className="flex items-center gap-1">
          <ThemeToggle />
          <Button asChild size="sm" variant="outline">
            <Link href={routes.login}>Sign in</Link>
          </Button>
        </nav>
      </Container>
    </header>
  );
}
