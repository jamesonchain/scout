import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Keyboard key hint, e.g. <Kbd>⌘</Kbd><Kbd>K</Kbd>. */
export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn(
        "num pointer-events-none inline-flex h-5 min-w-5 select-none items-center justify-center rounded-sm border bg-muted px-1 text-[11px] font-medium text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}
