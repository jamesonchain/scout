"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, m, type Variants } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import type { NavLink } from "@/config/marketing";
import { routes } from "@/config/routes";
import { navHref, useCurrentLink } from "./nav-links";

const panel: Variants = {
  closed: { opacity: 0, y: -8 },
  open: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", bounce: 0.2, duration: 0.35, staggerChildren: 0.04, delayChildren: 0.04 },
  },
};

const item: Variants = {
  closed: { opacity: 0, y: -4 },
  open: { opacity: 1, y: 0, transition: { duration: 0.2, ease: "easeOut" } },
};

/**
 * Menu for small screens. Slides down over a dimmed page, closes on a link
 * tap (the smooth scroll to a section carries on), on Escape, on a tap
 * outside and when the page changes.
 */
export function MobileNav({ links }: { links: readonly NavLink[] }) {
  const [open, setOpen] = useState(false);
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  // The backdrop portal mounts on first open, so server and client markup match.
  const [portal, setPortal] = useState(false);
  const pathname = usePathname();
  const current = useCurrentLink(links);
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

  const close = () => setOpen(false);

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
          setPortal(true);
          setOpen((value) => !value);
        }}
      >
        {open ? <X /> : <Menu />}
      </Button>
      {!portal
        ? null
        : createPortal(
            <AnimatePresence>
              {open ? (
                <m.div
                  key="backdrop"
                  aria-hidden="true"
                  data-testid="mobile-nav-backdrop"
                  className="fixed inset-0 top-14 z-30 bg-black/40 md:hidden"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={close}
                />
              ) : null}
            </AnimatePresence>,
            document.body,
          )}
      <AnimatePresence>
        {open ? (
          <m.div
            key="panel"
            id={panelId}
            variants={panel}
            initial="closed"
            animate="open"
            exit="closed"
            className="absolute inset-x-0 top-14 border-b bg-background px-4 pt-2 pb-6 shadow-sm"
          >
            <nav aria-label="Main">
              <ul className="flex flex-col">
                {links.map((link) => (
                  <m.li key={link.href} variants={item}>
                    <Link
                      href={navHref(link, pathname)}
                      aria-current={current(link)}
                      onClick={close}
                      className="block rounded-md px-2 py-3 text-base text-muted-foreground hover:text-foreground aria-[current]:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </m.li>
                ))}
              </ul>
            </nav>
            <m.div variants={item} className="mt-4 grid grid-cols-2 gap-2">
              <Button asChild variant="outline">
                <Link href={routes.login} onClick={close}>
                  Sign in
                </Link>
              </Button>
              <Button asChild variant="brand">
                <Link href={routes.signup} onClick={close}>
                  Start free
                </Link>
              </Button>
            </m.div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
