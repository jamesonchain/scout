import { Kanban, LayoutDashboard, LifeBuoy, Radar, Settings, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import { routes } from "@/config/routes";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Two-key "go to" shortcut, e.g. ["g", "o"]. */
  shortcut: [string, string];
};

/** Main app navigation. Items are added as each area ships. */
export const MAIN_NAV: NavItem[] = [
  { title: "Dashboard", href: routes.overview, icon: LayoutDashboard, shortcut: ["g", "d"] },
  { title: "Searches", href: routes.searches, icon: Radar, shortcut: ["g", "s"] },
  { title: "Leads", href: routes.leads, icon: Users, shortcut: ["g", "l"] },
  { title: "Pipeline", href: routes.pipeline, icon: Kanban, shortcut: ["g", "p"] },
];

export const SECONDARY_NAV: NavItem[] = [
  { title: "Settings", href: routes.settings, icon: Settings, shortcut: ["g", ","] },
  { title: "Help", href: routes.appHelp, icon: LifeBuoy, shortcut: ["g", "h"] },
];

/** Shown only to people on ADMIN_EMAILS. No shortcut: it is not part of the everyday app. */
export const ADMIN_NAV_ITEM: Omit<NavItem, "shortcut"> = { title: "Admin", href: routes.admin, icon: ShieldCheck };

/** True when `pathname` is the item's page or one of its sub-pages. */
export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
