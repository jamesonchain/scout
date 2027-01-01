"use client";

import { useRef, useState, type TouchEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { BookOpen, ChevronRight, Ellipsis, Kanban, LayoutDashboard, LogOut, Radar, Settings, ShieldCheck, Tag, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { CreditsMeter } from "@/components/app/credits-meter";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { routes } from "@/config/routes";
import { isActive } from "@/config/navigation";
import { signOutNow } from "@/lib/sign-out";
import type { Inbox } from "@/server/notifications/inbox";
import { cn } from "@/lib/utils";

const TABS = [
  { title: "Dashboard", href: routes.overview, icon: LayoutDashboard },
  { title: "Leads", href: routes.leads, icon: Users },
  { title: "Pipeline", href: routes.pipeline, icon: Kanban },
  { title: "Searches", href: routes.searches, icon: Radar },
] as const;

function MoreLink({ href, icon: Icon, children, onClick }: { href: string; icon: LucideIcon; children: ReactNode; onClick: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex min-h-14 items-center gap-3 rounded-xl px-3 text-base font-medium hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
      <span className="flex-1">{children}</span>
      <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}

export function MobileBottomNav({
  credits,
  inbox,
  isAdmin,
}: {
  credits: { balance: number; granted: number };
  inbox: Inbox;
  isAdmin: boolean;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const touchStartY = useRef<number | null>(null);
  const moreActive = [routes.settings, routes.settingsBilling, routes.appHelp, routes.admin].some((href) => isActive(pathname, href));

  const onHandleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartY.current = event.touches[0]?.clientY ?? null;
  };

  const onHandleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const endY = event.changedTouches[0]?.clientY;
    if (touchStartY.current !== null && endY !== undefined && endY - touchStartY.current > 72) setMoreOpen(false);
    touchStartY.current = null;
  };

  return (
    <>
      <nav
        data-mobile-bottom-nav=""
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-40 h-[calc(64px+env(safe-area-inset-bottom))] border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="grid h-16 grid-cols-5">
          {TABS.map(({ title, href, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground",
                  active && "text-brand-text dark:text-brand",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                <span className="truncate">{title}</span>
              </Link>
            );
          })}
          <button
            type="button"
            aria-expanded={moreOpen}
            aria-pressed={moreActive}
            onClick={() => setMoreOpen(true)}
            className={cn(
              "flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground",
              (moreOpen || moreActive) && "text-brand-text dark:text-brand",
            )}
          >
            <Ellipsis className="size-5" aria-hidden="true" />
            <span>More</span>
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          data-mobile-more-sheet=""
          className="max-h-[90dvh] gap-3 overflow-hidden rounded-t-2xl pb-[calc(16px+env(safe-area-inset-bottom))] md:hidden"
        >
          <div
            onTouchStart={onHandleTouchStart}
            onTouchEnd={onHandleTouchEnd}
            className="mx-auto mt-3 flex h-4 w-12 shrink-0 touch-none items-center justify-center"
            aria-hidden="true"
          >
            <span className="h-1.5 w-10 rounded-full bg-muted-foreground/30" />
          </div>
          <SheetHeader className="px-5 py-0">
            <SheetTitle className="text-xl font-semibold">More</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 overflow-y-auto px-5 pb-2">
            <section aria-label="Lead credits" className="mb-4 flex items-center justify-between gap-3 rounded-2xl border bg-card p-4">
              <div>
                <p className="text-sm font-medium">Lead credits</p>
                <p className="num text-2xl font-semibold">{Math.max(0, credits.balance)}</p>
              </div>
              <CreditsMeter balance={credits.balance} granted={credits.granted} />
            </section>

            <div className="divide-y rounded-2xl border px-1" role="group" aria-label="Workspace">
              <MoreLink href={routes.settings} icon={Settings} onClick={() => setMoreOpen(false)}>Settings</MoreLink>
              <MoreLink href={routes.settingsBilling} icon={Tag} onClick={() => setMoreOpen(false)}>Billing</MoreLink>
              <MoreLink href={routes.appHelp} icon={BookOpen} onClick={() => setMoreOpen(false)}>Help</MoreLink>
              {isAdmin ? <MoreLink href={routes.admin} icon={ShieldCheck} onClick={() => setMoreOpen(false)}>Admin</MoreLink> : null}
              <div className="flex min-h-14 items-center gap-3 px-3">
                <span className="flex-1 text-base font-medium">Notifications</span>
                <NotificationBell initial={inbox} />
              </div>
            </div>

            <div className="mt-4 divide-y rounded-2xl border px-1">
              <div className="flex min-h-14 items-center justify-between gap-3 px-3">
                <span className="text-base font-medium">Theme</span>
                <ThemeToggle />
              </div>
              <button
                type="button"
                onClick={() => signOutNow()}
                className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-base font-medium text-left hover:bg-muted/70"
              >
                <LogOut className="size-5 text-muted-foreground" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}