import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { CommandMenuButton } from "@/components/app/command-menu";
import { CreditsMeter } from "@/components/app/credits-meter";
import { UserMenu } from "@/components/app/user-menu";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ChristmasLights } from "@/components/seasonal/christmas-lights";
import { SnowToggle } from "@/components/seasonal/snow-toggle";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { routes } from "@/config/routes";
import type { Inbox } from "@/server/notifications/inbox";
import { MobileAppHeader } from "@/components/app/mobile-app-header";

export function AppTopbar({
  user,
  credits,
  inbox,
}: {
  user: { name: string; email: string; image?: string | null };
  credits: { balance: number; granted: number };
  inbox: Inbox;
}) {
  return (
    <header
      data-app-topbar=""
      className="sticky top-0 z-30 flex h-[calc(3.5rem+env(safe-area-inset-top))] shrink-0 items-center gap-1 border-b bg-background/80 px-3 pt-[env(safe-area-inset-top)] backdrop-blur supports-[backdrop-filter]:bg-background/60 md:h-12 md:gap-2 md:pt-0"
    >
      {/* Phones get a calm header: no light strip. */}
      <ChristmasLights className="hidden md:block" />
      <div className="flex min-w-0 flex-1 md:hidden">
        <MobileAppHeader />
      </div>
      <div className="hidden min-w-0 flex-1 items-center gap-1 md:flex">
        <SidebarTrigger aria-label="Toggle sidebar" />
        <Link
          href={routes.overview}
          aria-label="Dashboard"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none md:hidden"
        >
          <Logo variant="mark" size={24} festive />
        </Link>
        <Separator orientation="vertical" className="mr-1 hidden data-vertical:h-4 data-vertical:self-center md:block" />
        <CommandMenuButton />
        <div className="ml-auto flex shrink-0 items-center gap-0.5 md:gap-1.5">
          <div className="hidden md:block">
            <CreditsMeter balance={credits.balance} granted={credits.granted} source="top_pill" />
          </div>
          <NotificationBell initial={inbox} />
          <SnowToggle className="hidden md:inline-flex" />
          <div className="hidden md:block">
            <ThemeToggle />
          </div>
          <UserMenu user={user} credits={credits} />
        </div>
      </div>
    </header>
  );
}
