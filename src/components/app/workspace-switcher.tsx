"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { switchWorkspaceAction } from "@/app/(app)/workspace-actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

export type SwitcherWorkspace = { id: string; name: string; planName: string };

function WorkspaceMark({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-md bg-foreground text-[11px] font-semibold text-background",
        className,
      )}
      aria-hidden="true"
    >
      {name.trim().charAt(0).toUpperCase() || "W"}
    </span>
  );
}

export function WorkspaceSwitcher({
  workspaces,
  currentId,
}: {
  workspaces: SwitcherWorkspace[];
  currentId: string;
}) {
  const { setOpenMobile } = useSidebar();
  const [pending, startTransition] = useTransition();
  const [optimisticId, setOptimisticId] = useOptimistic(currentId);
  const current = workspaces.find((w) => w.id === optimisticId) ?? workspaces[0];

  function select(id: string) {
    // Switching keeps the page, so the phone drawer is closed here rather than by the route change.
    setOpenMobile(false);
    if (id === optimisticId) return;
    startTransition(async () => {
      setOptimisticId(id);
      const result = await switchWorkspaceAction(id);
      if (result?.error) toast.error(result.error);
    });
  }

  if (!current) return null;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent"
            >
              <WorkspaceMark name={current.name} />
              <span className="flex min-w-0 flex-1 flex-col text-left leading-tight">
                <span className="truncate text-sm font-medium">{current.name}</span>
                <span className="truncate text-xs text-muted-foreground">{current.planName}</span>
              </span>
              {/* The visible name and plan lead the accessible name, as WCAG 2.5.3 asks. */}
              <span className="sr-only">Switch workspace</span>
              {pending ? (
                <Spinner className="size-3.5 text-muted-foreground" />
              ) : (
                <ChevronsUpDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
              )}
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-56">
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
              Workspaces
            </DropdownMenuLabel>
            {workspaces.map((workspace) => (
              <DropdownMenuItem key={workspace.id} onSelect={() => select(workspace.id)}>
                <WorkspaceMark name={workspace.name} className="size-5 text-[10px]" />
                <span className="flex-1 truncate">{workspace.name}</span>
                {workspace.id === optimisticId ? (
                  <Check className="size-4" aria-label="Current workspace" />
                ) : null}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
