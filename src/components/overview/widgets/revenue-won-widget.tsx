import { formatNumber } from "@/lib/format";
import { WidgetStat } from "./widget-parts";
import { CountUp } from "@/components/motion/count-up";

export function RevenueWonWidget({ revenueWonCents, dealsWon }: { revenueWonCents: number; dealsWon: number }) {
  return (
    <WidgetStat
      value={<CountUp value={revenueWonCents} format="money" />}
      hint={
        <>
          <span className="num">{formatNumber(dealsWon)}</span> {dealsWon === 1 ? "deal" : "deals"} won
        </>
      }
    />
  );
}
