import { Send } from "lucide-react";
import { cn } from "@/lib/utils";

/** What every outreach template and draft says about sending. */
export const SEND_IT_YOURSELF = "Scout never sends messages for you. You send each one yourself.";

/** The line under every outreach template: Scout drafts, the user sends. */
export function SendYourselfNote({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-center gap-1.5 text-xs text-muted-foreground", className)}>
      <Send className="size-3.5 shrink-0" aria-hidden="true" />
      {SEND_IT_YOURSELF}
    </p>
  );
}
