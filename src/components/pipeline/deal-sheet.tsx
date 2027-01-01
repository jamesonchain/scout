"use client";

import { ArrowUpRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { removeDealAction, updateDealAction } from "@/app/(app)/pipeline/actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { routes } from "@/config/routes";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { centsToInput, parseMoneyInput } from "@/lib/money";
import type { DealFormInput } from "@/lib/pipeline/deal-schema";
import { dateToDateInput } from "@/lib/pipeline/next-step";
import type { DealCardData } from "./deal-card";

export type SheetDeal = DealCardData & {
  leadId: string;
  stageId: string;
  lostReason: string | null;
  proposalId: string | null;
};
type Stage = { id: string; name: string; kind: "open" | "won" | "lost" };

type Props = {
  deal: SheetDeal | null;
  stages: Stage[];
  onOpenChange: (open: boolean) => void;
  onMove: (dealId: string, stageId: string) => void;
  /** Called with the saved values so the board updates without waiting. */
  onSaved: (dealId: string, values: Partial<SheetDeal>) => void;
  onRemoved: (dealId: string) => void;
  /** Extra content, such as the deal's proposal. */
  children?: React.ReactNode;
};

/** Edit a deal: stage, value, next step and date. Opens from a card on the board. */
export function DealSheet({ deal, stages, onOpenChange, onMove, onSaved, onRemoved, children }: Props) {
  const isMobile = useIsMobile();
  return (
    <Sheet open={deal !== null} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        data-return-id={deal?.id}
        className={cn("flex w-full flex-col gap-0 md:max-w-md", isMobile && "max-h-[90dvh] rounded-t-2xl pb-[env(safe-area-inset-bottom)]")}
      >
        {deal ? (
          <DealForm
            key={deal.id}
            deal={deal}
            stages={stages}
            onMove={onMove}
            onSaved={onSaved}
            onRemoved={onRemoved}
            onClose={() => onOpenChange(false)}
          >
            {children}
          </DealForm>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function DealForm({
  deal,
  stages,
  onMove,
  onSaved,
  onRemoved,
  onClose,
  children,
}: Omit<Props, "deal" | "onOpenChange"> & { deal: SheetDeal; onClose: () => void }) {
  const [errors, setErrors] = useState<Partial<Record<keyof DealFormInput, string>>>({});
  const [saving, startSave] = useTransition();
  const [removing, startRemove] = useTransition();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const stage = stages.find((s) => s.id === deal.stageId);

  const save = (form: FormData) => {
    const input: DealFormInput = {
      title: String(form.get("title") ?? ""),
      value: String(form.get("value") ?? ""),
      nextStep: String(form.get("nextStep") ?? ""),
      nextStepAt: String(form.get("nextStepAt") ?? ""),
      lostReason: String(form.get("lostReason") ?? ""),
    };
    startSave(async () => {
      const result = await updateDealAction(deal.id, input);
      if (!result.ok) {
        if ("field" in result) setErrors({ [result.field]: result.error });
        else toast.error(result.error);
        return;
      }
      setErrors({});
      onSaved(deal.id, {
        title: input.title.trim(),
        valueCents: input.value.trim() ? (parseMoneyInput(input.value) ?? deal.valueCents) : 0,
        nextStep: input.nextStep.trim() || null,
        nextStepAt: input.nextStepAt ? new Date(`${input.nextStepAt}T12:00:00.000Z`) : null,
        lostReason: input.lostReason.trim() || null,
      });
      toast.success("Deal saved");
      onClose();
    });
  };

  const remove = () =>
    startRemove(async () => {
      const result = await removeDealAction(deal.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onRemoved(deal.id);
      toast.success("Removed from the pipeline");
      onClose();
    });

  return (
    <form action={save} className="flex min-h-0 flex-1 flex-col">
      <SheetHeader className="border-b">
        <SheetTitle>{deal.title}</SheetTitle>
        <SheetDescription className="flex min-w-0 flex-col items-start gap-1">
          {deal.domain ? <span className="max-w-full truncate">{deal.domain}</span> : null}
          <Link
            href={routes.lead(deal.leadId)}
            className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-foreground hover:underline"
          >
            Open lead <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
        <div className="flex flex-col gap-2">
          <span id="deal-stage-label" className="text-sm font-medium">
            Stage
          </span>
          <Select value={deal.stageId} onValueChange={(stageId) => onMove(deal.id, stageId)}>
            <SelectTrigger aria-labelledby="deal-stage-label" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {stages.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <FormField id="deal-title" label="Name" error={errors.title}>
          <Input
            id="deal-title"
            name="title"
            defaultValue={deal.title}
            maxLength={120}
            required
            aria-invalid={errors.title ? true : undefined}
            aria-describedby="deal-title-error"
          />
        </FormField>

        <FormField id="deal-value" label="Deal value" hint="What the project is worth. Counts as revenue when won." error={errors.value}>
          <InputGroup>
            <InputGroupAddon>$</InputGroupAddon>
            <InputGroupInput
              id="deal-value"
              name="value"
              inputMode="decimal"
              defaultValue={deal.valueCents > 0 ? centsToInput(deal.valueCents) : ""}
              placeholder="2,500"
              className="font-mono"
              aria-invalid={errors.value ? true : undefined}
              aria-describedby="deal-value-hint deal-value-error"
            />
          </InputGroup>
        </FormField>

        <FormField id="deal-next-step" label="Next step" error={errors.nextStep}>
          <Input
            id="deal-next-step"
            name="nextStep"
            defaultValue={deal.nextStep ?? ""}
            placeholder="Follow up on the audit"
            maxLength={200}
            aria-invalid={errors.nextStep ? true : undefined}
            aria-describedby="deal-next-step-error"
          />
        </FormField>

        <FormField
          id="deal-next-step-at"
          label="Next step date"
          hint="Scout emails you a reminder on the day."
          error={errors.nextStepAt}
        >
          <Input
            id="deal-next-step-at"
            name="nextStepAt"
            type="date"
            defaultValue={deal.nextStepAt ? dateToDateInput(deal.nextStepAt) : ""}
            className="w-fit font-mono"
            aria-invalid={errors.nextStepAt ? true : undefined}
            aria-describedby="deal-next-step-at-hint deal-next-step-at-error"
          />
        </FormField>

        {stage?.kind === "lost" ? (
          <FormField id="deal-lost-reason" label="Why it was lost" error={errors.lostReason}>
            <Input
              id="deal-lost-reason"
              name="lostReason"
              defaultValue={deal.lostReason ?? ""}
              placeholder="Went with another designer"
              maxLength={300}
              aria-describedby="deal-lost-reason-error"
            />
          </FormField>
        ) : (
          <input type="hidden" name="lostReason" value={deal.lostReason ?? ""} />
        )}

        {children}
      </div>

      <SheetFooter className="flex-row items-center justify-between border-t">
        {confirmRemove ? (
          <div className="flex items-center gap-2">
            <Button type="button" variant="destructive" size="sm" onClick={remove} disabled={removing}>
              {removing ? <Spinner /> : null}
              Remove deal and proposals
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmRemove(false)}>
              Keep
            </Button>
          </div>
        ) : (
          <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmRemove(true)}>
            <Trash2 aria-hidden="true" />
            Remove
          </Button>
        )}
        <Button type="submit" disabled={saving}>
          {saving ? <Spinner /> : null}
          Save
        </Button>
      </SheetFooter>
    </form>
  );
}
