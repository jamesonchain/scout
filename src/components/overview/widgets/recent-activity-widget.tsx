import { History } from "lucide-react";
import Link from "next/link";
import { routes } from "@/config/routes";
import { formatRelativeTime } from "@/lib/format";
import { describeLeadEvent } from "@/lib/leads/events";
import type { ActivityItem } from "@/server/overview/widgets";
import { WidgetEmpty } from "./widget-parts";

export function RecentActivityWidget({ items, now }: { items: ActivityItem[]; now: Date }) {
  if (items.length === 0) {
    return (
      <WidgetEmpty
        icon={History}
        text="Scans, reports, replies and wins show up here as they happen."
        action={{ href: routes.newSearch, label: "Start a search" }}
      />
    );
  }
  return (
    <ol className="-mx-2 flex flex-col">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={routes.lead(item.leadId)}
            className="flex items-start justify-between gap-3 rounded-md px-2 py-1.5 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm">{item.name}</span>
              <span className="truncate text-xs text-muted-foreground">{describeLeadEvent(item.type, item.data)}</span>
            </span>
            <time dateTime={item.createdAt} className="shrink-0 text-xs text-muted-foreground">
              {formatRelativeTime(item.createdAt, now)}
            </time>
          </Link>
        </li>
      ))}
    </ol>
  );
}
