import { CalendarCheck } from "lucide-react";
import Link from "next/link";
import { routes } from "@/config/routes";
import { dueState } from "@/lib/pipeline/next-step";
import { cn } from "@/lib/utils";
import type { DueDeal } from "@/server/overview/widgets";
import { WidgetEmpty, WidgetLink } from "./widget-parts";

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function NextStepsDueWidget({ deals, now }: { deals: DueDeal[]; now: Date }) {
  if (deals.length === 0) {
    return (
      <WidgetEmpty
        icon={CalendarCheck}
        text="Nothing due today. Next steps you set on deals show up here."
        action={{ href: routes.pipeline, label: "Open pipeline" }}
      />
    );
  }
  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      <ul className="-mx-2 flex flex-col">
        {deals.map((deal) => {
          const at = new Date(deal.nextStepAt);
          const overdue = dueState(at, now) === "overdue";
          return (
            <li key={deal.dealId}>
              <Link
                href={routes.lead(deal.leadId)}
                className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm">{deal.title}</span>
                  {deal.nextStep ? <span className="truncate text-xs text-muted-foreground">{deal.nextStep}</span> : null}
                </span>
                <span className={cn("num shrink-0 text-xs", overdue ? "text-danger" : "text-warning")}>
                  {overdue ? `Overdue, ${shortDate.format(at)}` : "Today"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <WidgetLink href={routes.pipeline}>Open pipeline</WidgetLink>
    </div>
  );
}
