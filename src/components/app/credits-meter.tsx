"use client";

import { Coins } from "lucide-react";
import Link from "next/link";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { routes } from "@/config/routes";
import { creditMeter } from "@/lib/credits";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";

/**
 * Lead credits left, with a small bar that turns amber when low and red when
 * empty. Links to billing to buy more.
 */
export function CreditsMeter({ balance, granted, source }: { balance: number; granted: number; source?: "top_pill" | "more_sheet" }) {
  const { ratio, level } = creditMeter(balance, granted);
  const label =
    level === "empty"
      ? "No lead credits left"
      : `${formatNumber(balance)} of ${formatNumber(granted)} lead credits left`;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href={routes.settingsBilling}
          onClick={() => source && track("upgrade_clicked", { source })}
          className="flex h-8 items-center gap-2 rounded-md border px-2.5 text-xs transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span
            className="flex items-center gap-2"
            role="meter"
            aria-label="Lead credits"
            aria-valuemin={0}
            aria-valuemax={granted}
            aria-valuenow={Math.max(0, balance)}
            aria-valuetext={label}
          >
            <Coins
              className={cn(
                "size-3.5",
                level === "empty" ? "text-danger" : level === "low" ? "text-warning" : "text-muted-foreground",
              )}
              aria-hidden="true"
            />
            <span className="num font-medium">{formatNumber(Math.max(0, balance))} <span className="sr-only">credits</span></span>
            <span className="hidden h-1 w-12 overflow-hidden rounded-full bg-muted sm:block" aria-hidden="true">
              <span
                className={cn(
                  "block h-full rounded-full transition-[width]",
                  level === "empty" ? "bg-danger" : level === "low" ? "bg-warning" : "bg-brand",
                )}
                style={{ width: `${Math.round(ratio * 100)}%` }}
              />
            </span>
          </span>
          <span className="sr-only">Buy more lead credits</span>
        </Link>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}. Click to buy more.</TooltipContent>
    </Tooltip>
  );
}
