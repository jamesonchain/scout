"use client";

import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/** Shown when a view fails to load. Always offers a retry; `actions` adds ways out, such as going home. */
export function ErrorState({
  title = "Couldn't load this",
  description = "Something went wrong on our side. Your data is safe. Try again in a moment.",
  onRetry,
  actions,
  className,
}: {
  title?: string;
  description?: string;
  onRetry: () => void;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-lg border px-6 py-12 text-center",
        className,
      )}
    >
      <div className="flex size-10 items-center justify-center rounded-lg bg-danger-subtle">
        <AlertTriangle className="size-5 text-danger" aria-hidden="true" />
      </div>
      <div className="flex max-w-sm flex-col gap-1">
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Button variant="outline" onClick={onRetry}>
        <RotateCw /> Try again
      </Button>
      {actions}
      <p className="text-xs text-muted-foreground">
        Still stuck? Email{" "}
        <a href={`mailto:${siteConfig.supportEmail}`} className="underline underline-offset-4 hover:text-foreground">
          {siteConfig.supportEmail}
        </a>
      </p>
    </div>
  );
}
