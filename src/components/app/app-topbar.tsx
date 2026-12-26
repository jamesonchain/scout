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
    <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <ChristmasLights />
      <SidebarTrigger aria-label="Toggle sidebar" />
      {/* On phones the sidebar is hidden, so the dashboard stays one tap away. */}
      <Link
        href={routes.overview}
        aria-label="Dashboard"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:hidden"
      >
        <Logo variant="mark" size={24} festive />
      </Link>
      <Separator orientation="vertical" className="mr-1 data-vertical:h-4 data-vertical:self-center" />
      <CommandMenuButton />
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <CreditsMeter balance={credits.balance} granted={credits.granted} />
        <NotificationBell initial={inbox} />
        <SnowToggle />
        <ThemeToggle />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
