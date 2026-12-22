import { PROPOSAL_STATUS_LABELS, type ProposalStatus } from "@/lib/proposals/status";
import { cn } from "@/lib/utils";

const tone: Record<ProposalStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-brand-subtle text-foreground",
  viewed: "bg-brand-subtle text-foreground",
  accepted: "bg-success-subtle text-success",
  declined: "bg-danger-subtle text-danger",
  expired: "bg-muted text-muted-foreground",
};

/** A proposal's status as a small pill. */
export function ProposalStatusBadge({ status, className }: { status: ProposalStatus; className?: string }) {
  return (
    <span
      className={cn("inline-flex h-5 items-center rounded-sm px-1.5 text-xs font-medium", tone[status], className)}
    >
      {PROPOSAL_STATUS_LABELS[status]}
    </span>
  );
}
