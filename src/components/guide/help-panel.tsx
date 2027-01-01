"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { guideSection } from "@/content/guide";
import { GuideSectionView } from "./guide-section";

const PUBLIC_LINKS = [
  { label: "Home", href: routes.home },
  { label: "Pricing", href: routes.pricing },
  { label: "How it works", href: routes.howItWorks },
  { label: "What's new", href: routes.changelog },
];

/**
 * The "?" beside a page title: opens the guide's section for this page in a
 * side panel, so help never takes you away from your work.
 */
export function HelpPanelButton({ section: id, mobile = false }: { section: string; mobile?: boolean }) {
  const section = guideSection(id);
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-sm" className={mobile ? "!size-11 text-muted-foreground hover:text-foreground" : "text-muted-foreground hover:text-foreground max-md:hidden"}>
          <Info aria-hidden="true" />
          <span className="sr-only">Help: {section.title}</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto data-[side=right]:sm:max-w-md max-md:inset-x-0 max-md:top-auto max-md:right-0 max-md:bottom-0 max-md:left-0 max-md:h-auto max-md:max-h-[90dvh] max-md:w-full max-md:max-w-none max-md:rounded-t-2xl">
        <SheetHeader className="border-b">
          <SheetTitle>How it works</SheetTitle>
          <SheetDescription>{section.title}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-6 px-4 pb-6">
          <GuideSectionView section={section} variant="panel" />
          <div className="flex flex-col gap-3 border-t pt-4 text-sm">
            <Link href={`${routes.appHelp}#${section.id}`} className="font-medium underline-offset-4 hover:underline">
              Open the full guide
            </Link>
            <p className="text-muted-foreground">
              Questions? Email{" "}
              <a href={`mailto:${siteConfig.supportEmail}`} className="text-foreground underline underline-offset-4">
                {siteConfig.supportEmail}
              </a>
              .
            </p>
            <ul aria-label="Scout website" className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
              {PUBLIC_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="underline-offset-4 hover:text-foreground hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
