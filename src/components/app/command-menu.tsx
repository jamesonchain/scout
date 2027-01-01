"use client";

import { Bell, BookOpen, Building2, Coins, FileText, LogOut, Monitor, Moon, Plus, Radar, Search, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { switchWorkspaceAction } from "@/app/(app)/workspace-actions";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { Kbd } from "@/components/ui/kbd";
import { MAIN_NAV, SECONDARY_NAV } from "@/config/navigation";
import { routes } from "@/config/routes";
import { useGoShortcuts } from "@/hooks/use-go-shortcuts";
import { useIsMobile } from "@/hooks/use-mobile";
import { signOutNow } from "@/lib/sign-out";

type CommandMenuContextValue = { open: boolean; setOpen: (open: boolean) => void };

const CommandMenuContext = createContext<CommandMenuContextValue | null>(null);

export type CommandMenuData = {
  recentSearches: { id: string; label: string }[];
  workspaces: { id: string; name: string }[];
  currentWorkspaceId: string;
};

/** Cmd K / Ctrl K command menu plus the G-then-key navigation shortcuts. */
export function CommandMenuProvider({ data, children }: { data: CommandMenuData; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { setTheme } = useTheme();
  const isMobile = useIsMobile();
  useGoShortcuts();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const run = useCallback((action: () => void | Promise<void>) => {
    setOpen(false);
    void action();
  }, []);

  const value = useMemo(() => ({ open, setOpen }), [open]);
  const otherWorkspaces = data.workspaces.filter((w) => w.id !== data.currentWorkspaceId);

  return (
    <CommandMenuContext value={value}>
      {children}
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Command menu"
        description="Search for a page or action"
        className="shadow-2xl duration-150 data-open:slide-in-from-top-2 sm:max-w-lg max-md:fixed max-md:inset-0 max-md:top-0 max-md:left-0 max-md:h-dvh max-md:w-full max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-none"
      >
        <Command className="max-md:rounded-none max-md:p-3">
          <CommandInput className="max-md:h-12 max-md:text-base" placeholder={isMobile ? "Search Scout…" : "Type a command or search…"} />
          <CommandList>
            <CommandEmpty>No results.</CommandEmpty>
            {data.recentSearches.length > 0 ? (
              <CommandGroup heading="Recent searches" className="md:hidden">
                {data.recentSearches.map((search) => (
                  <CommandItem key={`mobile-${search.id}`} value={`search ${search.label}`} className="min-h-14 px-3 text-base" onSelect={() => run(() => router.push(routes.search(search.id)))}>
                    <Radar aria-hidden="true" />{search.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            <CommandGroup heading="Quick actions">
              <CommandItem value="new search find businesses" className="max-md:min-h-14 max-md:px-3 max-md:text-base" onSelect={() => run(() => router.push(routes.newSearch))}>
                <Plus aria-hidden="true" />
                New search
              </CommandItem>
              <CommandItem
                value="buy credits billing plan upgrade top up"
                className="max-md:min-h-14 max-md:px-3 max-md:text-base" onSelect={() => run(() => router.push(routes.settingsBilling))}
              >
                <Coins aria-hidden="true" />
                Buy credits
              </CommandItem>
              <CommandItem
                value="notifications push alerts email preferences"
                className="max-md:min-h-14 max-md:px-3 max-md:text-base" onSelect={() => run(() => router.push(routes.settingsNotifications))}
              >
                <Bell aria-hidden="true" />
                Notification settings
              </CommandItem>
              <CommandItem
                value="templates outreach email whatsapp sms call script"
                className="max-md:min-h-14 max-md:px-3 max-md:text-base" onSelect={() => run(() => router.push(routes.settingsTemplates))}
              >
                <FileText aria-hidden="true" />
                Edit outreach templates
              </CommandItem>
            <CommandItem value="how it works guide help tour credits" className="max-md:min-h-14 max-md:px-3 max-md:text-base" onSelect={() => run(() => router.push(routes.appHelp))}>
                <BookOpen aria-hidden="true" />
                How it works
              </CommandItem>
            </CommandGroup>
            <CommandGroup heading="Go to" className="max-md:hidden">
              {[...MAIN_NAV, ...SECONDARY_NAV].map((item) => (
                <CommandItem key={item.href} onSelect={() => run(() => router.push(item.href))}>
                  <item.icon aria-hidden="true" />
                  {item.title}
                  <CommandShortcut className="num uppercase">{item.shortcut.join(" ")}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
            {data.recentSearches.length > 0 ? (
              <CommandGroup heading="Recent searches" className="max-md:hidden">
                {data.recentSearches.map((search) => (
                  <CommandItem
                    key={search.id}
                    value={`search ${search.label}`}
                    onSelect={() => run(() => router.push(routes.search(search.id)))}
                  >
                    <Radar aria-hidden="true" />
                    {search.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {otherWorkspaces.length > 0 ? (
              <CommandGroup heading="Switch workspace">
                {otherWorkspaces.map((workspace) => (
                  <CommandItem
                    key={workspace.id}
                    value={`workspace ${workspace.name}`}
                    onSelect={() =>
                      run(async () => {
                        const result = await switchWorkspaceAction(workspace.id);
                        if (result?.error) toast.error(result.error);
                      })
                    }
                  >
                    <Building2 aria-hidden="true" />
                    {workspace.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            <CommandSeparator className="max-md:hidden" />
            <CommandGroup heading="Theme" className="max-md:hidden">
              <CommandItem onSelect={() => run(() => setTheme("light"))}>
                <Sun aria-hidden="true" /> Light theme
              </CommandItem>
              <CommandItem onSelect={() => run(() => setTheme("dark"))}>
                <Moon aria-hidden="true" /> Dark theme
              </CommandItem>
              <CommandItem onSelect={() => run(() => setTheme("system"))}>
                <Monitor aria-hidden="true" /> System theme
              </CommandItem>
            </CommandGroup>
            <CommandGroup heading="Account" className="max-md:hidden">
              <CommandItem
                onSelect={() =>
                  run(() => signOutNow())
                }
              >
                <LogOut aria-hidden="true" /> Sign out
              </CommandItem>
            </CommandGroup>
          </CommandList>
          <div
            aria-hidden="true"
            className="hidden items-center gap-4 border-t px-3 py-2 text-[11px] text-muted-foreground md:flex"
          >
            <span className="flex items-center gap-1">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> to move
            </span>
            <span className="flex items-center gap-1">
              <Kbd>↵</Kbd> to open
            </span>
            <span className="flex items-center gap-1">
              <Kbd>esc</Kbd> to close
            </span>
            <span className="ml-auto hidden items-center gap-1 sm:flex">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd> anywhere
            </span>
          </div>
        </Command>
      </CommandDialog>
    </CommandMenuContext>
  );
}

export function useCommandMenu() {
  const context = use(CommandMenuContext);
  if (!context) throw new Error("useCommandMenu must be used inside CommandMenuProvider");
  return context;
}

/** Top bar button that opens the command menu and shows its shortcut. */
export function CommandMenuButton() {
  const { setOpen } = useCommandMenu();
  return (
    <Button
      variant="outline"
      onClick={() => setOpen(true)}
      className="h-8 min-w-0 flex-1 justify-start gap-2 px-2.5 text-muted-foreground sm:w-64 sm:flex-none max-md:size-12 max-md:flex-none max-md:justify-center max-md:px-0"
      aria-keyshortcuts="Meta+K Control+K"
      aria-label="Search or jump to… ⌘ K"
    >
      <Search aria-hidden="true" />
      <span className="sr-only" aria-hidden="true">Search or jump to…</span>
      <span className="hidden flex-1 truncate text-left font-normal md:flex" aria-hidden="true">Search or jump to…</span>
      <span className="hidden items-center gap-0.5 sm:flex" aria-hidden="true">
        <Kbd>⌘</Kbd>
        <Kbd>K</Kbd>
      </span>
    </Button>
  );
}
