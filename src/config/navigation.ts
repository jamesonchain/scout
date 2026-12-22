import { LayoutDashboard, Radar, Settings, type LucideIcon } from "lucide-react";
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
  { title: "Overview", href: routes.overview, icon: LayoutDashboard, shortcut: ["g", "o"] },
  { title: "Searches", href: routes.searches, icon: Radar, shortcut: ["g", "s"] },
];

export const SECONDARY_NAV: NavItem[] = [
  { title: "Settings", href: routes.settings, icon: Settings, shortcut: ["g", ","] },
];

/** True when `pathname` is the item's page or one of its sub-pages. */
export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
