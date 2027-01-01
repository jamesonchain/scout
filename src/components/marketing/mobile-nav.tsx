"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import type { NavLink } from "@/config/marketing";
import { navHref, useCurrentLink } from "./nav-links";
import { SiteAccount } from "./site-account";

/** Full-screen mobile navigation, rendered outside the header's backdrop-filter containing block. */
export function MobileNav({ links }: { links: readonly NavLink[] }) {
  const [requestedOpen, setRequestedOpen] = useState(false);
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const pathname = usePathname();
  const current = useCurrentLink(links);
  const panelId = useId();
  const open = requestedOpen && openedOn === pathname;

  useEffect(() => {
    if (!open) return;
    document.documentElement.dataset.siteMenuOpen = "true";
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setRequestedOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      delete document.documentElement.dataset.siteMenuOpen;
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setRequestedOpen(false);

  return (
    <>
      <div className="md:hidden">
        <Button
          variant="ghost"
          size="icon"
          className="max-md:size-12"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => {
            if (open) {
              setRequestedOpen(false);
              return;
            }
            setOpenedOn(pathname);
            setRequestedOpen(true);
          }}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </Button>
      </div>
      {open
        ? createPortal(
            <div
              id={panelId}
              role="dialog"
              aria-modal="true"
              aria-label="Site menu"
              className="fixed inset-0 z-50 h-dvh overflow-y-auto bg-background px-5 pt-[env(safe-area-inset-top)] pb-[calc(24px+env(safe-area-inset-bottom))] md:hidden"
            >
              <div className="mx-auto w-full max-w-3xl">
                <div className="flex h-14 items-center justify-between border-b">
                  <Link href="/" aria-label="Scout home" onClick={close} className="inline-flex min-h-12 items-center">
                    <Logo size={20} />
                  </Link>
                  <Button variant="ghost" size="icon" className="size-12" aria-label="Close menu" onClick={close}>
                    <X aria-hidden="true" />
                  </Button>
                </div>
                <nav aria-label="Main">
                  <ul className="flex flex-col divide-y">
                    {links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={navHref(link, pathname)}
                          aria-current={current(link)}
                          onClick={close}
                          className="flex min-h-14 items-center px-2 text-lg text-muted-foreground hover:text-foreground aria-[current]:font-medium aria-[current]:text-brand-text"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
                <div className="border-t">
                  <SiteAccount variant="menu" onNavigate={close} />
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
