import { Users } from "lucide-react";
import { routes } from "@/config/routes";
import { formatNumber } from "@/lib/format";
import { WidgetEmpty, WidgetStat } from "./widget-parts";
import { CountUp } from "@/components/motion/count-up";

export function LeadsFoundWidget({ leads, leadsLast30 }: { leads: number; leadsLast30: number }) {
  if (leads === 0) {
    return <WidgetEmpty icon={Users} text="Leads from your searches add up here." action={{ href: routes.newSearch, label: "Start a search" }} />;
  }
  return (
    <WidgetStat
      value={<CountUp value={leads} />}
      hint={
        <>
          <span className="num">{formatNumber(leadsLast30)}</span> added in the last 30 days
        </>
      }
    />
  );
}
