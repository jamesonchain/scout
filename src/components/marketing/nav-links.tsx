"use client";

import { m } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavLink } from "@/config/marketing";
import { routes } from "@/config/routes";
import { useActiveSection } from "@/hooks/use-active-section";
import { cn } from "@/lib/utils";

/** True when the link is the current page or a page below it. */
export function isActiveLink(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** On the home page a link with a section jumps to it; everywhere else it opens its page. */
export function navHref(link: NavLink, pathname: string): string {
  return pathname === routes.home && link.section ? `#${link.section}` : link.href;
}

/** Section ids the header follows while scrolling, only on the home page. */
export function trackedSections(links: readonly NavLink[], pathname: string): string[] {
  if (pathname !== routes.home) return [];
  return links.flatMap((link) => (link.section ? [link.section] : []));
}

/**
 * Which link is current: the section being read on the home page, otherwise
 * the page itself. Section links report "location", pages report "page".
 */
export function useCurrentLink(links: readonly NavLink[]) {
  const pathname = usePathname();
  const section = useActiveSection(trackedSections(links, pathname));
  return (link: NavLink): "page" | "location" | undefined => {
    if (pathname === routes.home && link.section) return section === link.section ? "location" : undefined;
    return isActiveLink(pathname, link.href) ? "page" : undefined;
  };
}

/**
 * Header links. A small pill marks the current page, or on the home page the
 * section being read, and slides between links as that changes.
 */
export function NavLinks({ links, className }: { links: readonly NavLink[]; className?: string }) {
  const pathname = usePathname();
  const current = useCurrentLink(links);
  return (
    <ul className={cn("flex items-center gap-1", className)}>
      {links.map((link) => {
        const state = current(link);
        return (
          <li key={link.href}>
            <Link
              href={navHref(link, pathname)}
              aria-current={state}
              className={cn(
                "relative block rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                state && "text-foreground",
              )}
            >
              {state ? (
                <m.span
                  layoutId="site-nav-indicator"
                  aria-hidden="true"
                  className="absolute inset-0 rounded-md bg-muted"
                  transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
                />
              ) : null}
              <span className="relative">{link.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
