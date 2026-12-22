import { Coins } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { creditMeter } from "@/lib/credits";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Lead credits left, with a small bar that turns amber when low and red when empty. */
export function CreditsMeter({ balance, granted }: { balance: number; granted: number }) {
  const { ratio, level } = creditMeter(balance, granted);
  const label =
    level === "empty"
      ? "No lead credits left"
      : `${formatNumber(balance)} of ${formatNumber(granted)} lead credits left`;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className="flex h-8 items-center gap-2 rounded-md border px-2.5 text-xs"
          role="meter"
          aria-label="Lead credits"
          aria-valuemin={0}
          aria-valuemax={granted}
          aria-valuenow={Math.max(0, balance)}
          aria-valuetext={label}
          tabIndex={0}
        >
          <Coins
            className={cn(
              "size-3.5",
              level === "empty" ? "text-danger" : level === "low" ? "text-warning" : "text-muted-foreground",
            )}
            aria-hidden="true"
          />
          <span className="num font-medium">{formatNumber(Math.max(0, balance))}</span>
          <span className="hidden h-1 w-12 overflow-hidden rounded-full bg-muted sm:block" aria-hidden="true">
            <span
              className={cn(
                "block h-full rounded-full transition-[width]",
                level === "empty" ? "bg-danger" : level === "low" ? "bg-warning" : "bg-brand",
              )}
              style={{ width: `${Math.round(ratio * 100)}%` }}
            />
          </span>
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
