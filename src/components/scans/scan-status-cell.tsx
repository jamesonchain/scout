import { ScoreBadge } from "@/components/scores/score-badge";
import { Spinner } from "@/components/ui/spinner";
import { opportunityLabel } from "@/lib/score";
import { ScanLeadButton } from "./scan-lead-button";

/** A lead's Opportunity Score, its scan in progress, or a button to scan it. */
export function ScanStatusCell({
  leadId,
  hasWebsite,
  scannable = hasWebsite,
  score,
  status,
}: {
  leadId: string;
  hasWebsite: boolean;
  /** Whether a scan can start; a website that isn't a public web address can't be scanned. */
  scannable?: boolean;
  score: number | null;
  status: "queued" | "running" | "completed" | "failed" | null;
}) {
  if (status === "queued" || status === "running") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
        <Spinner className="size-3.5" />
        Scanning
      </span>
    );
  }
  // A lead with no website is scored when it is found, with no scan behind it.
  if (score !== null && (status === "completed" || !hasWebsite)) {
    return (
      <span className="inline-flex items-center gap-2">
        <ScoreBadge score={score} kind="opportunity" />
        <span className="hidden text-xs text-muted-foreground xl:inline">{opportunityLabel(score)}</span>
      </span>
    );
  }
  if (!hasWebsite) return <span className="text-xs text-muted-foreground">No website</span>;
  if (!scannable) return <span className="text-xs text-muted-foreground">Can&apos;t scan</span>;
  return (
    <ScanLeadButton leadIds={[leadId]} variant={status === "failed" ? "ghost" : "outline"} aria-label={status === "failed" ? "Scan failed, try again" : "Scan website"}>
      {status === "failed" ? "Retry" : "Scan"}
    </ScanLeadButton>
  );
}
