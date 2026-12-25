import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Shown when a view has no data yet. Always offers exactly one next action,
 * per the design rules. `festive` is copy for the Christmas season, swapped
 * in by CSS from the page script so it never flashes.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  festive,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  festive?: { title: string; description: string };
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed px-6 py-12 text-center",
        className,
      )}
    >
      <div className="flex size-10 items-center justify-center rounded-lg border bg-muted/50">
        <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
      </div>
      <div className="flex max-w-sm flex-col gap-1">
        <h3 className="text-sm font-medium">
          {festive ? (
            <>
              <span className="season-off">{title}</span>
              <span className="season-only">{festive.title}</span>
            </>
          ) : (
            title
          )}
        </h3>
        <p className="text-sm text-muted-foreground">
          {festive ? (
            <>
              <span className="season-off">{description}</span>
              <span className="season-only">{festive.description}</span>
            </>
          ) : (
            description
          )}
        </p>
      </div>
      {action}
    </div>
  );
}
