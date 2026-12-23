import { GlobeOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Marks a business with no website of its own: the strongest kind of lead. */
export function NoWebsiteBadge({ className }: { className?: string }) {
  return (
    <Badge variant="outline" className={cn("gap-1 border-brand/40 bg-brand-subtle font-normal text-foreground", className)}>
      <GlobeOff className="size-3" aria-hidden="true" />
      No website
    </Badge>
  );
}
