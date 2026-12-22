"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import type { NavLink } from "@/config/marketing";
import { routes } from "@/config/routes";
import { isActiveLink } from "./nav-links";

/** Disclosure menu for small screens. Closes on navigation and on Escape. */
export function MobileNav({ links }: { links: readonly NavLink[] }) {
  const [open, setOpen] = useState(false);
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const pathname = usePathname();
  const panelId = useId();

  // Navigating away closes the menu.
  if (open && openedOn !== pathname) {
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <Button
        variant="ghost"
        size="icon"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => {
          setOpenedOn(pathname);
          setOpen((value) => !value);
        }}
      >
        {open ? <X /> : <Menu />}
      </Button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-14 border-b bg-background px-4 pt-2 pb-6 shadow-sm"
      >
        <nav aria-label="Main">
          <ul className="flex flex-col">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={isActiveLink(pathname, link.href) ? "page" : undefined}
                  className="block rounded-md px-2 py-3 text-base text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button asChild variant="outline">
            <Link href={routes.login}>Sign in</Link>
          </Button>
          <Button asChild variant="brand">
            <Link href={routes.login}>Start free</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
