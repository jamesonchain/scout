export type ProposalStatus = "draft" | "sent" | "viewed" | "accepted" | "declined" | "expired";

/** The status a person should see: a sent proposal past its date has expired even before a job marks it. */
export function effectiveStatus(proposal: { status: ProposalStatus; expiresAt: Date | null }, now: Date): ProposalStatus {
  const open = proposal.status === "sent" || proposal.status === "viewed";
  if (open && proposal.expiresAt && proposal.expiresAt.getTime() <= now.getTime()) return "expired";
  return proposal.status;
}

/** Drafts and open proposals can still be changed. Accepted, declined and expired ones are a record. */
export function canEditProposal(status: ProposalStatus): boolean {
  return status === "draft" || status === "sent" || status === "viewed";
}

/** Only a proposal that was sent, and has not expired, can be accepted. */
export function canAcceptProposal(status: ProposalStatus): boolean {
  return status === "sent" || status === "viewed";
}

export const PROPOSAL_STATUS_LABELS: Record<ProposalStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  viewed: "Opened",
  accepted: "Accepted",
  declined: "Declined",
  expired: "Expired",
};
