import { Contact } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Marks a lead with at least one public way to reach the business. */
export function ContactFoundBadge({ className }: { className?: string }) {
  return (
    <Badge variant="outline" className={cn("gap-1 border-success/40 bg-success-subtle font-normal text-foreground", className)}>
      <Contact className="size-3" aria-hidden="true" />
      Contact found
    </Badge>
  );
}
