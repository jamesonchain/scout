"use client";

import { usePathname } from "next/navigation";
import { CommandMenuButton } from "@/components/app/command-menu";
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

export function MobileAppHeader() {
  const pathname = usePathname();
  const backHref = backHrefFor(pathname);

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 md:hidden">
      {backHref ? (
        <BackLink
          href={backHref}
          label={titleFor(backHref)}
          className="max-md:size-12 max-md:shrink-0 max-md:justify-center max-md:px-0 max-md:text-[0px]"
        />
      ) : null}
      <h1 className="mobile-page-title min-w-0 flex-1 truncate text-2xl font-bold">{titleFor(pathname)}</h1>
      <CommandMenuButton />
    </div>
  );
}