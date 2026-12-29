import { Spinner } from "@/components/ui/spinner";
import { ScanLeadButton } from "@/components/scans/scan-lead-button";
import { clampScore, opportunityLabel, opportunityTone, type ScoreTone } from "@/lib/score";
import { cn } from "@/lib/utils";

const fills: Record<ScoreTone, string> = {
  good: "bg-success",
  fair: "bg-warning",
  poor: "bg-danger",
};

/** Hidden until the row is hovered or the button focused, on screens that can hover. */
const revealOnHover =
  "transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100";

function Bar({ score }: { score: number | null }) {
  return (
    <span className="relative h-1.5 w-12 shrink-0 overflow-hidden rounded-full bg-muted" aria-hidden="true">
      {score !== null ? (
        <span className={cn("fill-in absolute inset-y-0 left-0 rounded-full", fills[opportunityTone(score)])} style={{ width: `${score}%` }} />
      ) : null}
    </span>
  );
}

/**
 * A lead's Opportunity Score in the leads table, always the same shape: a
 * small bar, the number and its label. Unscanned leads keep the shape with
 * a muted "Not scanned" and a quiet scan button that shows on row hover
 * (always on touch screens, and whenever it has keyboard focus).
 */
export function OpportunityCell({
  leadId,
  name,
  hasWebsite,
  scannable = hasWebsite,
  score,
  status,
}: {
  leadId: string;
  name: string;
  hasWebsite: boolean;
  /** Whether a scan can start; a website that isn't a public web address can't be scanned. */
  scannable?: boolean;
  score: number | null;
  status: "queued" | "running" | "completed" | "failed" | null;
}) {
  const scanning = status === "queued" || status === "running";
  // A lead with no website is scored when it is found, with no scan behind it.
  const value = !scanning && score !== null && (status === "completed" || !hasWebsite) ? clampScore(score) : null;

  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <Bar score={value} />
      {value !== null ? (
        <>
          <span className="num pop-in w-5 text-right text-sm font-medium">{value}</span>
          <span className="text-xs text-muted-foreground">{opportunityLabel(value)}</span>
        </>
      ) : scanning ? (
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
          <Spinner className="size-3.5" />
          Scanning
        </span>
      ) : (
        <>
          <span className="num w-5 text-right text-sm text-muted-foreground" aria-hidden="true">
            –
          </span>
          <span className="text-xs text-muted-foreground">
            {!hasWebsite ? "Not scored" : status === "failed" ? "Scan failed" : "Not scanned"}
          </span>
          {scannable ? (
            <ScanLeadButton
              leadIds={[leadId]}
              variant="ghost"
              size="icon-xs"
              aria-label={status === "failed" ? `Scan ${name} again` : `Scan ${name}`}
              // On phones the button is a full 44px tap target that doesn't make the line taller.
              className={cn("text-muted-foreground hover:text-foreground max-md:-my-3", status !== "failed" && revealOnHover)}
            >
              {null}
            </ScanLeadButton>
          ) : null}
        </>
      )}
    </span>
  );
}
