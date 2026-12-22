"use client";

import { ArrowUpRight, CalendarClock, Kanban } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { addToPipelineAction } from "@/app/(app)/pipeline/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { routes } from "@/config/routes";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  leadId: string;
  deal: {
    stageName: string;
    stageKind: "open" | "won" | "lost";
    valueCents: number;
    currency: string;
    nextStep: string | null;
    /** Already formatted on the server. */
    nextStepDate: string | null;
  } | null;
};

const kindDot = { open: "bg-muted-foreground/50", won: "bg-success", lost: "bg-danger" } as const;

/** Where the lead stands on the pipeline, or a button to put it there. */
export function LeadPipelinePanel({ leadId, deal }: Props) {
  const router = useRouter();
  const [adding, startAdd] = useTransition();

  if (!deal) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">Track this lead from first email to won.</p>
        <Button
          variant="outline"
          className="w-full"
          disabled={adding}
          onClick={() =>
            startAdd(async () => {
              const result = await addToPipelineAction(leadId);
              if (!result.ok) {
                toast.error(result.error);
                return;
              }
              toast.success("Added to the pipeline");
              router.refresh();
            })
          }
        >
          {adding ? <Spinner /> : <Kanban aria-hidden="true" />}
          Add to pipeline
        </Button>
      </div>
    );
  }

  return (
    <dl className="flex flex-col gap-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <dt className="text-muted-foreground">Stage</dt>
        <dd className="flex items-center gap-2 font-medium">
          <span className={cn("size-2 rounded-full", kindDot[deal.stageKind])} aria-hidden="true" />
          {deal.stageName}
        </dd>
      </div>
      <div className="flex items-center justify-between gap-2">
        <dt className="text-muted-foreground">Value</dt>
        <dd className="num">{deal.valueCents > 0 ? formatMoney(deal.valueCents, deal.currency) : "Not set"}</dd>
      </div>
      {deal.nextStep || deal.nextStepDate ? (
        <div className="flex flex-col gap-1">
          <dt className="text-muted-foreground">Next step</dt>
          <dd className="flex items-start gap-1.5">
            <CalendarClock className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>
              {deal.nextStepDate ? <span className="num">{deal.nextStepDate}</span> : null}
              {deal.nextStepDate && deal.nextStep ? " · " : null}
              {deal.nextStep}
            </span>
          </dd>
        </div>
      ) : null}
      <Link href={routes.pipeline} className="inline-flex w-fit items-center gap-0.5 text-sm font-medium hover:underline">
        Open pipeline <ArrowUpRight className="size-3.5" aria-hidden="true" />
      </Link>
    </dl>
  );
}
