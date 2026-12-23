import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * Marks marketing content made from Scout's sample reports, so no one takes
 * a demo lead for their own data or a customer.
 */
export function ExampleBadge({ className }: { className?: string }) {
  return (
    <Badge variant="outline" className={cn("text-muted-foreground", className)}>
      Example
    </Badge>
  );
}
