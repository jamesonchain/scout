import { AtSign, Camera, Clock, FileText, MessageCircle, MessagesSquare, Phone, SearchX, type LucideIcon } from "lucide-react";
import { describeReach, REACH_LABELS, type ReachChannel, type ReachStatus } from "@/lib/leads/reach";
import { cn } from "@/lib/utils";

export const REACH_ICONS: Record<ReachChannel, LucideIcon> = {
  email: AtSign,
  phone: Phone,
  whatsapp: MessageCircle,
  instagram: Camera,
  facebook: MessagesSquare,
  form: FileText,
};

/**
 * "How to reach: Email · Phone · WhatsApp", every channel Scout found for a
 * business, or "No contact found" once it has looked everywhere it can.
 * Before the contact search has run it says so instead of guessing.
 */
export function HowToReach({
  channels,
  status,
  className,
}: {
  channels: ReachChannel[];
  status: ReachStatus;
  className?: string;
}) {
  return (
    <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-sm", className)}>
      <span className="sr-only">How to reach: {status === "unchecked" ? "not checked yet" : describeReach(channels)}</span>
      <span className="text-muted-foreground" aria-hidden="true">
        How to reach
      </span>
      {status === "reachable" ? (
        channels.map((channel) => {
          const Icon = REACH_ICONS[channel];
          return (
            <span key={channel} className="inline-flex items-center gap-1.5" aria-hidden="true">
              <Icon className="size-3.5 text-success" />
              {REACH_LABELS[channel]}
            </span>
          );
        })
      ) : status === "none" ? (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground" aria-hidden="true">
          <SearchX className="size-3.5" />
          No contact found
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground" aria-hidden="true">
          <Clock className="size-3.5" />
          Not checked yet
        </span>
      )}
    </p>
  );
}

/** The compact form for table rows: one icon per channel, with spoken and hover labels. */
export function ReachIcons({ channels, status }: { channels: ReachChannel[]; status: ReachStatus }) {
  if (status !== "reachable") {
    return (
      <span className="shrink-0 text-xs whitespace-nowrap text-muted-foreground">
        {status === "none" ? "No contact found" : "Not checked yet"}
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5" role="img" aria-label={`How to reach: ${describeReach(channels)}`}>
      {channels.map((channel) => {
        const Icon = REACH_ICONS[channel];
        return (
          <span key={channel} title={REACH_LABELS[channel]} className="inline-flex">
            <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
          </span>
        );
      })}
    </span>
  );
}
