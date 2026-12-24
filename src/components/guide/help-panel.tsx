"use client";

import { CircleHelp } from "lucide-react";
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
export function HelpPanelButton({ section: id }: { section: string }) {
  const section = guideSection(id);
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground">
          <CircleHelp aria-hidden="true" />
          <span className="sr-only">How {section.title.toLowerCase()} works</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto data-[side=right]:sm:max-w-md">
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
