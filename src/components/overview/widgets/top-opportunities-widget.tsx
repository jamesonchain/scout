import { Target } from "lucide-react";
import Link from "next/link";
import { ScoreBadge } from "@/components/scores/score-badge";
import { routes } from "@/config/routes";
import type { TopOpportunity } from "@/server/overview/widgets";
import { WidgetEmpty, WidgetLink } from "./widget-parts";

export function TopOpportunitiesWidget({ leads }: { leads: TopOpportunity[] }) {
  if (leads.length === 0) {
    return (
      <WidgetEmpty
        icon={Target}
        text="Scan leads to see whose websites need you most."
        action={{ href: routes.leads, label: "Go to leads" }}
      />
    );
  }
  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      <ol className="stagger-in -mx-2 flex flex-col">
        {leads.map((lead) => (
          <li key={lead.leadId}>
            <Link
              href={routes.lead(lead.leadId)}
              className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm">{lead.name}</span>
                {lead.domain ? <span className="truncate text-xs text-muted-foreground">{lead.domain}</span> : null}
              </span>
              <ScoreBadge score={lead.score} kind="opportunity" className="pop-in" />
            </Link>
          </li>
        ))}
      </ol>
      <WidgetLink href={routes.leads}>All leads</WidgetLink>
    </div>
  );
}
