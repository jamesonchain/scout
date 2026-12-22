import type { LeadEventType } from "@/db/schema";
import { formatRelativeTime } from "@/lib/format";
import { describeLeadEvent } from "@/lib/leads/events";

type TimelineEvent = {
  id: string;
  type: LeadEventType;
  data: Record<string, unknown> | null;
  createdAt: Date;
  actorName: string | null;
};

/** The lead's history, newest first. */
export function ActivityTimeline({ events, now }: { events: TimelineEvent[]; now: Date }) {
  if (events.length === 0) return <p className="text-sm text-muted-foreground">No activity yet.</p>;
  return (
    <ol className="relative flex flex-col gap-4 border-l pl-4">
      {events.map((event) => (
        <li key={event.id} className="relative flex flex-col gap-0.5 text-sm">
          <span className="absolute top-1.5 -left-[1.3rem] size-2 rounded-full border-2 border-background bg-muted-foreground/60" aria-hidden="true" />
          <span>{describeLeadEvent(event.type, event.data)}</span>
          <span className="text-xs text-muted-foreground">
            <time dateTime={event.createdAt.toISOString()}>{formatRelativeTime(event.createdAt, now)}</time>
            {event.actorName ? ` · ${event.actorName}` : null}
          </span>
        </li>
      ))}
    </ol>
  );
}
