import { routes } from "@/config/routes";
import { creditMeter } from "@/lib/credits";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { WidgetStat } from "./widget-parts";
import { CountUp } from "@/components/motion/count-up";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export function CreditsLeftWidget({ balance, granted, planName }: { balance: number; granted: number; planName: string }) {
  const { ratio, level } = creditMeter(balance, granted);
  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      <p className="text-xs font-medium text-muted-foreground">{planName}</p>
      <WidgetStat
        value={<CountUp value={Math.max(0, balance)} />}
        hint={
          <>
            of <span className="num">{formatNumber(granted)}</span> lead credits on {planName}
          </>
        }
      />
      <div
        role="meter"
        aria-label="Credits remaining"
        aria-valuemin={0}
        aria-valuemax={Math.max(granted, 1)}
        aria-valuenow={Math.max(0, balance)}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("fill-in h-full rounded-full", level === "healthy" ? "bg-foreground/70" : level === "low" ? "bg-warning" : "bg-danger")}
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </div>
      <Button asChild variant="brand" className="w-full"><Link href={routes.settingsBilling}>Get more leads</Link></Button>
    </div>
  );
}
