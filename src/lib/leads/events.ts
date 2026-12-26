import type { LeadEventType } from "@/db/schema";

type EventData = Record<string, unknown> | null;

const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);

/** One plain-English line for a lead timeline event. */
export function describeLeadEvent(type: LeadEventType, data: EventData): string {
  switch (type) {
    case "created":
      return "Found by a search";
    case "unlocked":
      if (data?.free !== true) return "Unlocked for 1 credit";
      return data.reason === "chain"
        ? "Unlocked at no cost: a chain or franchise branch"
        : "Unlocked at no cost: Scout found no way to reach them";
    case "scanned": {
      const score = num(data?.opportunityScore);
      const cached = data?.cached === true;
      const base = score === null ? "Website scanned" : `Website scanned: Opportunity Score ${score}`;
      return cached ? `${base} (recent scan reused)` : base;
    }
    case "note_added":
      return "Notes updated";
    case "stage_changed":
      return typeof data?.to === "string" ? `Moved to ${data.to}` : "Pipeline stage changed";
    case "report_created":
      return "Audit report created";
    case "report_viewed":
      return "Audit report opened by the prospect";
    case "email_drafted":
      return "Outreach email drafted";
    case "proposal_sent":
      return "Proposal sent";
    case "proposal_viewed":
      return "Proposal opened by the prospect";
    case "proposal_accepted":
      return "Proposal accepted";
    case "deal_won":
      return "Deal won";
    case "deal_lost":
      return "Deal lost";
    case "credit_refunded":
      return "1 credit refunded: Scout found no way to reach them";
  }
}
