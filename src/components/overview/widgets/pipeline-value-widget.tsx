import { routes } from "@/config/routes";
import { formatMoney, formatNumber } from "@/lib/format";
import { WidgetLink, WidgetStat } from "./widget-parts";

export function PipelineValueWidget({ openDeals, openValueCents }: { openDeals: number; openValueCents: number }) {
  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      <WidgetStat
        value={formatMoney(openValueCents)}
        hint={
          <>
            <span className="num">{formatNumber(openDeals)}</span> open {openDeals === 1 ? "deal" : "deals"}
          </>
        }
      />
      <WidgetLink href={routes.pipeline}>Open pipeline</WidgetLink>
    </div>
  );
}
