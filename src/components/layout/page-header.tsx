import type { ReactNode } from "react";
import { HelpPanelButton } from "@/components/guide/help-panel";
import { cn } from "@/lib/utils";

/** Title row for app pages: title, optional "?" guide link, description and actions. */
export function PageHeader({
  title,
  description,
  actions,
  help,
  className,
}: {
  title: ReactNode;
  /** The guide section (from src/content/guide.ts) the "?" beside the title opens. */
  help?: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex min-w-0 items-center gap-1">
          <h1 className="mobile-page-title max-md:hidden truncate text-xl font-semibold tracking-tight">{title}</h1>
          {help ? <HelpPanelButton section={help} /> : null}
        </div>
        {description ? (
          <p className="page-header-description text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}
