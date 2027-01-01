"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { CommandMenuButton } from "@/components/app/command-menu";
import { Logo } from "@/components/brand/logo";
import { HelpPanelButton } from "@/components/guide/help-panel";
import { BackLink } from "@/components/navigation/back-link";
import { pageLabelFor } from "@/lib/navigation/page-labels";
import { routes } from "@/config/routes";

function titleFor(pathname: string) {
  if (pathname.endsWith("/quote")) return "Quote builder";
  if (pathname.endsWith("/mockup")) return "Redesign";
  if (pathname === routes.appBilling) return "Billing";
  const label = pageLabelFor(pathname);
  return label ? `${label[0]?.toUpperCase()}${label.slice(1)}` : "Scout";
}

function backHrefFor(pathname: string) {
  if (pathname.startsWith("/leads/")) {
    const parts = pathname.split("/").filter(Boolean);
    return parts.length > 2 ? `/leads/${parts[1]}` : routes.leads;
  }
  if (pathname.startsWith("/searches/")) return routes.searches;
  if (pathname.startsWith("/settings/")) return routes.settings;
  if (pathname.startsWith("/admin/")) return routes.admin;
  if (pathname.startsWith("/proposals/")) return routes.pipeline;
  if (pathname.startsWith("/app/")) return routes.overview;
  return null;
}

const MAIN_TABS = new Set([routes.overview, routes.leads, routes.pipeline, routes.searches]);

function helpSectionFor(pathname: string) {
  if (pathname === routes.overview) return "dashboard";
  if (pathname === routes.leads) return "leads";
  if (pathname === routes.pipeline) return "pipeline";
  if (pathname.startsWith("/searches")) return "searches";
  if (pathname.startsWith("/leads/")) return "scan";
  if (pathname.startsWith("/settings/billing")) return "credits";
  if (pathname.startsWith("/settings/team")) return "team";
  if (pathname.startsWith("/settings/branding")) return "white-label";
  if (pathname.startsWith("/settings/notifications")) return "notifications";
  if (pathname.startsWith("/settings/templates")) return "templates";
  if (pathname.startsWith("/settings")) return "settings";
  if (pathname === routes.appBilling) return "credits";
  if (pathname.startsWith("/proposals/")) return "pipeline";
  return null;
}

export function MobileAppHeader() {
  const pathname = usePathname();
  const backHref = backHrefFor(pathname);
  const mainTab = MAIN_TABS.has(pathname as (typeof routes.overview | typeof routes.leads | typeof routes.pipeline | typeof routes.searches));
  const helpSection = helpSectionFor(pathname);

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 md:hidden">
      {mainTab ? (
        <Link
          href={routes.home}
          aria-label="Scout home"
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Logo variant="mark" size={24} />
        </Link>
      ) : backHref ? (
        <BackLink
          href={backHref}
          label={titleFor(backHref)}
          className="max-md:size-12 max-md:shrink-0 max-md:justify-center max-md:px-0 max-md:text-[0px]"
        />
      ) : null}
      <h1 className="mobile-page-title min-w-0 flex-1 truncate text-2xl font-bold">{titleFor(pathname)}</h1>
      {helpSection ? <HelpPanelButton section={helpSection} mobile /> : null}
      <CommandMenuButton />
    </div>
  );
}
