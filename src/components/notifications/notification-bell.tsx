"use client";

import { Bell, Check, CheckCheck, Settings2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import {
  getInboxAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/(app)/notification-actions";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { routes } from "@/config/routes";
import { formatRelativeTime } from "@/lib/format";
import { newlyArrived, unreadBadge, withAllRead, withItemRead } from "@/lib/notifications/inbox-state";
import { RETURN_HIGHLIGHT_MS } from "@/hooks/use-return-position";
import { RETURN_TTL_MS } from "@/lib/navigation/return-position";
import { cn } from "@/lib/utils";
import type { Inbox } from "@/server/notifications/inbox";
import { NotificationIcon } from "./notification-icon";

/** How often an open tab checks for new notifications. */
const REFRESH_MS = 60_000;

/** Notifications worth interrupting for with a toast when they arrive. */
const TOAST_TYPES = ["report_opened"] as const;

const INBOX_POSITION = "scout:return:notifications";

/** Where the inbox list was scrolled, and which notification was opened, for the next time it opens. */
function saveInboxPosition(list: HTMLElement | null, itemId: string) {
  try {
    window.sessionStorage.setItem(INBOX_POSITION, JSON.stringify({ top: list?.scrollTop ?? 0, itemId, at: Date.now() }));
  } catch {
    // Storage blocked: the list opens at the top.
  }
}

/** Opening the inbox again after opening a notification: the same scroll, with that notification highlighted. */
function restoreInboxPosition(list: HTMLUListElement | null) {
  if (!list) return;
  let saved: { top?: unknown; itemId?: unknown; at?: unknown } | null = null;
  try {
    saved = JSON.parse(window.sessionStorage.getItem(INBOX_POSITION) ?? "null");
    window.sessionStorage.removeItem(INBOX_POSITION);
  } catch {
    return;
  }
  if (!saved || typeof saved.at !== "number" || Date.now() - saved.at > RETURN_TTL_MS) return;
  if (typeof saved.top === "number") list.scrollTop = saved.top;
  const item = typeof saved.itemId === "string" ? list.querySelector(`[data-return-id="${CSS.escape(saved.itemId)}"]`) : null;
  if (!item) return;
  item.setAttribute("data-returned", "");
  window.setTimeout(() => item.removeAttribute("data-returned"), RETURN_HIGHLIGHT_MS);
}

/**
 * The bell in the top bar: unread count, the latest notifications, and ways
 * to mark them read. It refreshes when opened, when the tab regains focus,
 * and every minute while the tab is visible. Read changes show at once and
 * are saved in the background. A prospect opening a report also slides in
 * a toast, with a link to the lead.
 */
export function NotificationBell({ initial }: { initial: Inbox }) {
  const [inbox, setInbox] = useState(initial);
  const [open, setOpen] = useState(false);
  const [saving, startTransition] = useTransition();
  const router = useRouter();
  const refreshing = useRef(false);
  const shown = useRef(initial);
  // Bumped by every local change and when it is saved: a refresh that started
  // before then would bring back what was just marked read, so it is dropped.
  const version = useRef(0);

  const refresh = useCallback(async () => {
    if (refreshing.current) return;
    refreshing.current = true;
    const started = version.current;
    try {
      const next = await getInboxAction();
      for (const item of newlyArrived(shown.current, next, TOAST_TYPES)) {
        const href = item.href;
        toast(item.title, {
          description: item.body ?? undefined,
          action: href ? { label: "Open lead", onClick: () => router.push(href) } : undefined,
        });
      }
      shown.current = next;
      if (started === version.current) setInbox(next);
    } catch {
      // Offline or signed out: keep what is shown.
    } finally {
      refreshing.current = false;
    }
  }, [router]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const timer = window.setInterval(onVisible, REFRESH_MS);
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const markRead = (id: string) => {
    version.current++;
    setInbox((current) => withItemRead(current, id));
    startTransition(async () => {
      await markNotificationReadAction(id).catch(() => undefined);
      version.current++;
    });
  };

  const markAllRead = () => {
    version.current++;
    setInbox((current) => withAllRead(current));
    startTransition(async () => {
      const result = await markAllNotificationsReadAction().catch(() => null);
      version.current++;
      if (!result) void refresh();
    });
  };

  const badge = unreadBadge(inbox.unread);
  const label = inbox.unread > 0 ? `Notifications, ${inbox.unread} unread` : "Notifications";

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) void refresh();
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={label} className="relative" data-testid="notification-bell">
          <Bell aria-hidden />
          {badge && (
            <span
              key={badge}
              aria-hidden
              className="num pop-in absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] leading-none font-semibold text-brand-foreground"
            >
              {badge}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(380px,calc(100vw-16px))] gap-0 p-0"
        aria-busy={saving}
        data-testid="notification-inbox"
      >
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <h2 className="text-sm font-medium">Notifications</h2>
          <Button variant="ghost" size="xs" onClick={markAllRead} disabled={inbox.unread === 0}>
            <CheckCheck aria-hidden />
            Mark all read
          </Button>
        </div>

        {inbox.items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <Bell aria-hidden className="size-5 text-muted-foreground" />
            <p className="text-sm font-medium">You&rsquo;re all caught up</p>
            <p className="text-xs text-muted-foreground">
              Finished scans, opened reports, replies and accepted proposals show up here.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-2">
              <Link href={routes.settingsNotifications} onClick={() => setOpen(false)}>
                Choose what you hear about
              </Link>
            </Button>
          </div>
        ) : (
          <ul ref={restoreInboxPosition} className="max-h-[min(420px,60vh)] overflow-y-auto py-1" aria-label="Latest notifications">
            {inbox.items.map((item) => (
              <li key={item.id} data-return-id={item.id} className="group relative">
                <Link
                  href={item.href ?? routes.overview}
                  onClick={(event) => {
                    saveInboxPosition(event.currentTarget.closest("ul"), item.id);
                    if (!item.read) markRead(item.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex gap-3 px-3 py-2.5 pr-10 outline-none hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
                    item.read && "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border",
                      item.read ? "bg-transparent" : "bg-brand-subtle text-brand-text dark:bg-brand/15 dark:text-brand",
                    )}
                  >
                    <NotificationIcon type={item.type} className="size-3.5" />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className={cn("text-sm leading-5", !item.read && "font-medium text-foreground")}>
                      {!item.read && <span className="sr-only">Unread: </span>}
                      {item.title}
                    </span>
                    {item.body && <span className="line-clamp-2 text-xs text-muted-foreground">{item.body}</span>}
                    <time dateTime={item.createdAt} className="text-xs text-muted-foreground">
                      {formatRelativeTime(item.createdAt)}
                    </time>
                  </span>
                </Link>
                {!item.read && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => markRead(item.id)}
                    aria-label={`Mark “${item.title}” read`}
                    title="Mark read"
                    className="absolute top-2.5 right-2"
                  >
                    <span aria-hidden className="size-2 rounded-full bg-brand group-hover:hidden group-focus-within:hidden" />
                    <Check aria-hidden className="hidden group-hover:block group-focus-within:block" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="border-t px-1 py-1">
          <Button asChild variant="ghost" size="sm" className="w-full justify-start text-muted-foreground">
            <Link href={routes.settingsNotifications} onClick={() => setOpen(false)}>
              <Settings2 aria-hidden />
              Notification settings
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
