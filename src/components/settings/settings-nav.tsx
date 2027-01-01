"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";

const ITEMS = [
  { title: "General", href: routes.settings },
  { title: "Profile", href: routes.settingsProfile },
  { title: "Team", href: routes.settingsTeam },
  { title: "Branding", href: routes.settingsBranding },
  { title: "Outreach", href: routes.settingsOutreach },
  { title: "Templates", href: routes.settingsTemplates },
  { title: "Notifications", href: routes.settingsNotifications },
  { title: "Billing", href: routes.settingsBilling },
];

/** Tabs for the settings area. */
export function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings" className="-mb-px flex gap-4 overflow-x-auto border-b max-md:mb-0 max-md:flex-col max-md:gap-0 max-md:overflow-visible max-md:rounded-2xl max-md:border max-md:px-3">
      {ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "border-b-2 px-1 pb-3 text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-md:flex max-md:min-h-14 max-md:items-center max-md:justify-between max-md:border-0 max-md:py-0",
              active
                ? "border-brand font-medium text-foreground max-md:text-brand-text"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {item.title}
            <ChevronRight className="size-4 text-muted-foreground md:hidden" aria-hidden="true" />
          </Link>
        );
      })}
    </nav>
  );
}
