"use client";

import { Check } from "lucide-react";
import { BuyButton } from "@/components/billing/buy-button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PLAN_HIGHLIGHTS, type PaidPlanId } from "@/config/billing";
import { getPlan } from "@/config/plans";
import { formatMoney } from "@/lib/format";
import { track } from "@/lib/analytics";

const PLAN_IDS: PaidPlanId[] = ["starter", "pro_monthly", "agency", "topup"];

export function UpgradeSheet({ open, onOpenChange, source = "out_of_credits" }: { open: boolean; onOpenChange: (open: boolean) => void; source?: "out_of_credits" }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-4xl overflow-y-auto p-5 md:p-6">
        <DialogHeader>
          <DialogTitle>Keep finding leads</DialogTitle>
          <DialogDescription>Choose a plan and go straight to secure checkout.</DialogDescription>
        </DialogHeader>
        <ul className="grid gap-3 md:grid-cols-4">
          {PLAN_IDS.map((id) => {
            const plan = getPlan(id);
            const highlights: readonly string[] = id === "pro_monthly" ? PLAN_HIGHLIGHTS.pro_monthly : PLAN_HIGHLIGHTS[id as Exclude<PaidPlanId, "pro_yearly">];
            return (
              <li key={id} className={id === "pro_monthly" ? "rounded-xl border-brand/60 bg-brand/5 p-4 ring-1 ring-brand/30" : "rounded-xl border bg-card p-4"}>
                {id === "pro_monthly" ? <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-text">Recommended</p> : null}
                <h3 className="font-medium">{plan.name.replace(" (yearly)", "")}</h3>
                <p className="mt-1 text-xl font-semibold">{formatMoney(plan.priceCents)}<span className="text-xs font-normal text-muted-foreground">{plan.interval === "monthly" ? "/month" : plan.interval === "yearly" ? "/year" : " once"}</span></p>
                <ul className="my-4 flex min-h-24 flex-col gap-2 text-xs text-muted-foreground">{highlights.map((item) => <li key={item} className="flex gap-2"><Check className="size-3.5 shrink-0 text-success" />{item}</li>)}</ul>
                <BuyButton planId={id} className="w-full" variant={id === "pro_monthly" ? "default" : "outline"} onClick={() => track("upgrade_clicked", { source })}>{id === "topup" ? "Top up" : "Choose plan"}</BuyButton>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
