import { CalendarClock, FileText } from "lucide-react";
import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { ScoreBadge } from "@/components/scores/score-badge";
import { formatMoney } from "@/lib/format";
import { dueState, type DueState } from "@/lib/pipeline/next-step";
import { cn } from "@/lib/utils";

export type DealCardData = {
  id: string;
  title: string;
  domain: string | null;
  opportunityScore: number | null;
  valueCents: number;
  currency: string;
  nextStep: string | null;
  nextStepAt: Date | null;
  proposalStatus: string | null;
  leadId?: string;
  mockup?: "none" | "draft" | "shared";
};

const dueClasses: Record<DueState, string> = {
  overdue: "text-danger",
  today: "text-warning",
  soon: "text-foreground",
  later: "text-muted-foreground",
};

const dueLabel: Record<DueState, string> = { overdue: "Overdue", today: "Today", soon: "", later: "" };

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

const PROPOSAL_LABELS: Record<string, string> = {
  draft: "Proposal draft",
  sent: "Proposal sent",
  viewed: "Proposal opened",
  accepted: "Proposal accepted",
  declined: "Proposal declined",
  expired: "Proposal expired",
};

type Props = ComponentPropsWithoutRef<"button"> & {
  deal: DealCardData;
  now: Date;
  /** The card is the floating copy shown while dragging. */
  overlay?: boolean;
  /** The card's place on the board while its copy is dragged. */
  placeholder?: boolean;
};

/** One deal on the pipeline board. A button: click or Enter opens the deal. */
export const DealCard = forwardRef<HTMLButtonElement, Props>(function DealCard(
  { deal, now, overlay, placeholder, className, ...props },
  ref,
) {
  const due = deal.nextStepAt ? dueState(deal.nextStepAt, now) : null;
  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        "card-hover flex w-full touch-manipulation flex-col gap-2 rounded-lg border bg-card p-3 text-left text-sm shadow-xs outline-none transition-[box-shadow,opacity,border-color] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
        // Picked up: it lifts and tilts a little, like a card in the hand.
        overlay && "scale-[1.03] rotate-[1.5deg] cursor-grabbing shadow-xl ring-1 ring-foreground/10 motion-reduce:scale-100 motion-reduce:rotate-0",
        placeholder && "opacity-40",
        className,
      )}
      {...props}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0 font-medium leading-5">{deal.title}</span>
        <ScoreBadge score={deal.opportunityScore} kind="opportunity" className="shrink-0" />
      </div>
      {deal.domain ? <span className="-mt-1 truncate text-xs text-muted-foreground">{deal.domain}</span> : null}
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={cn("num", deal.valueCents > 0 ? "text-foreground" : "text-muted-foreground")}>
          {deal.valueCents > 0 ? formatMoney(deal.valueCents, deal.currency) : "No value"}
        </span>
        {deal.proposalStatus ? (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <FileText className="size-3" aria-hidden="true" />
            {PROPOSAL_LABELS[deal.proposalStatus] ?? "Proposal"}
          </span>
        ) : null}
      </div>
      {deal.nextStep || deal.nextStepAt ? (
        <div className={cn("flex items-center gap-1.5 text-xs", due ? dueClasses[due] : "text-muted-foreground")}>
          <CalendarClock className="size-3.5 shrink-0" aria-hidden="true" />
          {deal.nextStepAt ? (
            <span className="num shrink-0">
              {due && dueLabel[due] ? dueLabel[due] : shortDate.format(deal.nextStepAt)}
            </span>
          ) : null}
          {deal.nextStep ? <span className="min-w-0 truncate text-muted-foreground">{deal.nextStep}</span> : null}
        </div>
      ) : null}
    </button>
  );
});
