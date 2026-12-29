import { routes } from "@/config/routes";
import { formatNumber } from "@/lib/format";
import { WidgetLink, WidgetStat } from "./widget-parts";
import { CountUp } from "@/components/motion/count-up";

export function PipelineValueWidget({ openDeals, openValueCents }: { openDeals: number; openValueCents: number }) {
  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      <WidgetStat
        value={<CountUp value={openValueCents} format="money" />}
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
