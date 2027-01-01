"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { WorkspaceSwitcher, type SwitcherWorkspace } from "@/components/app/workspace-switcher";
import { Logo } from "@/components/brand/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { ADMIN_NAV_ITEM, MAIN_NAV, SECONDARY_NAV, isActive, type NavItem } from "@/config/navigation";
import { routes } from "@/config/routes";

function NavList({ items, pathname }: { items: Omit<NavItem, "shortcut">[]; pathname: string }) {
  return (
    <SidebarMenu>
      {items.map((item) => (
        <SidebarMenuItem key={item.href}>
          <SidebarMenuButton asChild isActive={isActive(pathname, item.href)} tooltip={item.title}>
            <Link href={item.href}>
              <item.icon aria-hidden="true" />
              <span>{item.title}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

export function AppSidebar({
  workspaces,
  currentWorkspaceId,
  isAdmin = false,
}: {
  workspaces: SwitcherWorkspace[];
  currentWorkspaceId: string;
  /** Adds the admin area link for people on the admin list. */
  isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const isMobile = useIsMobile();
  const { setOpenMobile } = useSidebar();
  // On phones the drawer closes whenever the page changes, however it changed.
  useEffect(() => setOpenMobile(false), [pathname, setOpenMobile]);
  if (isMobile) return null;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        {/* Full logo when open, the mark alone when collapsed to icons. */}
        <Link
          href={routes.overview}
          aria-label="Scout overview"
          className="flex h-8 items-center rounded-md px-2 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <Logo size={20} festive className="group-data-[collapsible=icon]:hidden" />
          <Logo variant="mark" size={26} festive className="hidden group-data-[collapsible=icon]:inline-flex" />
        </Link>
        <WorkspaceSwitcher workspaces={workspaces} currentId={currentWorkspaceId} />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup role="navigation" aria-label="Main navigation">
          <SidebarGroupContent>
            <NavList items={MAIN_NAV} pathname={pathname} />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <NavList items={isAdmin ? [ADMIN_NAV_ITEM, ...SECONDARY_NAV] : SECONDARY_NAV} pathname={pathname} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
