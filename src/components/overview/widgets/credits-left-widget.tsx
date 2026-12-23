import { routes } from "@/config/routes";
import { creditMeter } from "@/lib/credits";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { WidgetLink, WidgetStat } from "./widget-parts";

export function CreditsLeftWidget({ balance, granted, planName }: { balance: number; granted: number; planName: string }) {
  const { ratio, level } = creditMeter(balance, granted);
  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      <WidgetStat
        value={formatNumber(Math.max(0, balance))}
        hint={
          <>
            of <span className="num">{formatNumber(granted)}</span> lead credits on {planName}
          </>
        }
      />
      <div
        role="meter"
        aria-label="Lead credits left"
        aria-valuemin={0}
        aria-valuemax={Math.max(granted, 1)}
        aria-valuenow={Math.max(0, balance)}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full", level === "healthy" ? "bg-foreground/70" : level === "low" ? "bg-warning" : "bg-danger")}
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </div>
      <WidgetLink href={routes.settingsBilling}>{level === "healthy" ? "Billing" : "Buy credits"}</WidgetLink>
    </div>
  );
}
