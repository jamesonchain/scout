"use client";

import { Bookmark, Check, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteViewAction, saveViewAction } from "@/app/(app)/leads/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { DEFAULT_VIEW, type LeadsViewState, type SavedLeadsView } from "@/lib/leads/view-state";

/**
 * Saved views: named filters, sorting and columns shared with the
 * workspace. Saving and deleting update the list straight away and roll
 * back if the server refuses.
 */
export function SavedViewsMenu({
  views: initialViews,
  state,
  activeViewId,
  onApply,
  compact = false,
}: {
  views: SavedLeadsView[];
  state: LeadsViewState;
  activeViewId: string | null;
  onApply: (view: SavedLeadsView | null) => void;
  compact?: boolean;
}) {
  const [views, setViews] = useState(initialViews);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const active = views.find((v) => v.id === activeViewId);

  const save = () =>
    startTransition(async () => {
      const result = await saveViewAction({ name, state });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setViews((current) => [...current, result.view].sort((a, b) => a.name.localeCompare(b.name)));
      onApply(result.view);
      setDialogOpen(false);
      setName("");
      toast.success(`Saved "${result.view.name}".`);
    });

  const remove = (view: SavedLeadsView) => {
    const previous = views;
    setViews((current) => current.filter((v) => v.id !== view.id));
    if (activeViewId === view.id) onApply(null);
    startTransition(async () => {
      const result = await deleteViewAction(view.id);
      if (!result.ok) {
        setViews(previous);
        toast.error(result.error ?? "Could not delete the view.");
      }
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size={compact ? "icon" : "default"} aria-label={compact ? "Saved views" : undefined} className={compact ? "size-10" : undefined}>
            <Bookmark aria-hidden="true" />
            <span className={compact ? "sr-only" : "max-w-32 truncate"}>{active?.name ?? "Views"}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel>Saved views</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => onApply({ id: "", name: "All leads", state: DEFAULT_VIEW })}>
            <Check className={activeViewId ? "invisible" : undefined} aria-hidden="true" />
            All leads
          </DropdownMenuItem>
          {views.map((view) => (
            <DropdownMenuItem key={view.id} onSelect={() => onApply(view)} className="group">
              <Check className={view.id === activeViewId ? undefined : "invisible"} aria-hidden="true" />
              <span className="flex-1 truncate">{view.name}</span>
              <button
                type="button"
                className="rounded-sm p-0.5 text-muted-foreground opacity-0 group-hover:opacity-100 group-focus:opacity-100 hover:text-destructive focus-visible:opacity-100"
                aria-label={`Delete view ${view.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  remove(view);
                }}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </button>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => {
              setError(null);
              setDialogOpen(true);
            }}
          >
            <Plus aria-hidden="true" />
            Save current view…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            className="flex flex-col gap-4"
          >
            <DialogHeader>
              <DialogTitle>Save view</DialogTitle>
              <DialogDescription>Keeps the current filters, sorting and columns for everyone in the workspace.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2">
              <Label htmlFor="view-name">Name</Label>
              <Input
                id="view-name"
                value={name}
                maxLength={40}
                autoFocus
                placeholder="Hot leads in Austin"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "view-name-error" : undefined}
                onChange={(e) => setName(e.target.value)}
              />
              {error ? (
                <p id="view-name-error" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
            <DialogFooter>
              <Button type="submit" disabled={pending}>
                {pending ? <Spinner /> : null}
                Save view
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
