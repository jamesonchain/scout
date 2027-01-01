"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CountUp } from "@/components/motion/count-up";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DealCardData } from "./deal-card";
import { SortableDealCard } from "./sortable-deal-card";

type Props = {
  stage: { id: string; key?: string; name: string; kind: "open" | "won" | "lost" };
  deals: DealCardData[];
  now: Date;
  onOpen: (dealId: string) => void;
  /** A dragged card is over this stage (or one of its cards). */
  highlighted?: boolean;
  className?: string;
  disabled?: boolean;
};

const kindDot = { open: "bg-muted-foreground/40", won: "bg-success", lost: "bg-danger" } as const;

/** One stage of the board: a drop target with its deals, count and total value. */
export function PipelineColumn({ stage, deals, now, onOpen, highlighted = false, className, disabled = false }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id, data: { type: "stage", stageId: stage.id }, disabled });
  const total = deals.reduce((sum, d) => sum + d.valueCents, 0);
  const headingId = `stage-${stage.id}`;

  return (
    <section
      aria-labelledby={headingId}
      data-drop-target={isOver || highlighted ? "" : undefined}
      className={cn(
        "flex max-h-full w-72 shrink-0 flex-col rounded-lg border bg-muted/30 transition-[background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
        (isOver || highlighted) && "border-brand/50 bg-brand-subtle/50 ring-2 ring-brand/20 dark:bg-brand/10",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
        <h2 id={headingId} className="flex items-center gap-2 text-sm font-medium">
          <span className={cn("size-2 rounded-full", kindDot[stage.kind])} aria-hidden="true" />
          {stage.name}
          <span className="num text-xs font-normal text-muted-foreground">
            {formatNumber(deals.length)}
            <span className="sr-only"> {deals.length === 1 ? "deal" : "deals"}</span>
          </span>
        </h2>
        {total > 0 ? <CountUp value={total} format="money" className="num text-xs text-muted-foreground" /> : null}
      </header>
      <SortableContext id={stage.id} items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} data-return-scroll={`stage-${stage.id}`} className="flex min-h-24 flex-col gap-2 overflow-y-auto px-2 pb-2">
          {deals.map((deal) => (
            <SortableDealCard key={deal.id} deal={deal} stage={stage} now={now} onOpen={onOpen} disabled={disabled} />
          ))}
          {deals.length === 0 ? (
            <li className="flex items-center justify-center rounded-md border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
              {highlighted ? "Drop it here" : "Drop deals here"}
            </li>
          ) : null}
        </ul>
      </SortableContext>
    </section>
  );
}
