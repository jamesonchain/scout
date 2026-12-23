import { formatMoney, formatNumber } from "@/lib/format";
import { WidgetStat } from "./widget-parts";

export function RevenueWonWidget({ revenueWonCents, dealsWon }: { revenueWonCents: number; dealsWon: number }) {
  return (
    <WidgetStat
      value={formatMoney(revenueWonCents)}
      hint={
        <>
          <span className="num">{formatNumber(dealsWon)}</span> {dealsWon === 1 ? "deal" : "deals"} won
        </>
      }
    />
  );
}
