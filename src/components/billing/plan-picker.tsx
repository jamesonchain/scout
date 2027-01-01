"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { BuyButton } from "@/components/billing/buy-button";
import { LaunchPrice, LaunchTag, useLaunchOffer } from "@/components/billing/launch-price";
import { Badge } from "@/components/ui/badge";
import { MERCHANT_OF_RECORD, type PaidPlanId, PLAN_HIGHLIGHTS } from "@/config/billing";
import type { LaunchOfferView } from "@/config/launch-offer";
import { getPlan } from "@/config/plans";
import { formatMoney } from "@/lib/format";
import { proYearlySavingsLabel } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { CountUp } from "@/components/motion/count-up";

type Interval = "monthly" | "yearly";

type Props = {
  /** Starter's launch price, while checkout applies it. */
  launchOffer?: LaunchOfferView | null;
  currentPlanId: string | null;
  hasActiveSubscription: boolean;
  canManage: boolean;
  billingEnabled: boolean;
};

const PRICE_SUFFIX = { one_time: "once", monthly: "/month", yearly: "/year" } as const;

function IntervalToggle({ value, onChange }: { value: Interval; onChange: (value: Interval) => void }) {
  const options: { value: Interval; label: string }[] = [
    { value: "monthly", label: "Monthly" },
    { value: "yearly", label: "Yearly" },
  ];
  return (
    <div role="radiogroup" aria-label="Pro billing" className="inline-flex rounded-md border p-0.5 text-xs">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-[4px] px-2.5 py-1 font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            value === option.value ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function PlanCard({
  planId,
  highlights,
  featured,
  current,
  action,
  toggle,
  note,
  offer,
}: {
  offer?: LaunchOfferView | null;
  planId: PaidPlanId;
  highlights: readonly string[];
  featured?: boolean;
  current: boolean;
  action: React.ReactNode;
  toggle?: React.ReactNode;
  note?: string;
}) {
  const plan = getPlan(planId);
  return (
    <li
      className={cn(
        "flex flex-col gap-5 rounded-lg border bg-card p-5",
        featured && "border-brand/60 ring-1 ring-brand/30",
      )}
      aria-label={`${plan.name.replace(" (yearly)", "")} plan`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{plan.name.replace(" (yearly)", "")}</h3>
        {current ? <Badge variant="secondary">Current plan</Badge> : toggle}
      </div>
      <div className="flex flex-col gap-1">
        <p className="flex items-baseline gap-1">
          {offer ? (
            <LaunchPrice offer={offer} listPriceCents={plan.priceCents} suffix={PRICE_SUFFIX[plan.interval]} size="md" />
          ) : (
            <>
              <CountUp value={plan.priceCents} format="money" className="num text-3xl font-semibold tracking-tight" />
              <span className="text-sm text-muted-foreground">{PRICE_SUFFIX[plan.interval]}</span>
            </>
          )}
        </p>
        {offer ? <LaunchTag offer={offer} /> : <p className="h-4 text-xs text-muted-foreground">{note}</p>}
      </div>
      <ul className="flex flex-1 flex-col gap-2 text-sm">
        {highlights.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
      {action}
    </li>
  );
}

/** Plans to buy: Starter, Pro (monthly or yearly) and Agency, plus top ups. */
export function PlanPicker({ launchOffer, currentPlanId, hasActiveSubscription, canManage, billingEnabled }: Props) {
  const offer = useLaunchOffer(launchOffer);
  const [interval, setProInterval] = useState<Interval>(currentPlanId === "pro_yearly" ? "yearly" : "monthly");
  const proPlanId: PaidPlanId = interval === "yearly" ? "pro_yearly" : "pro_monthly";
  const canBuy = canManage && billingEnabled;

  const buy = (planId: PaidPlanId, label: string, current: boolean) => (
    <BuyButton
      planId={planId}
      className="w-full"
      variant={planId.startsWith("pro") ? "default" : "outline"}
      disabled={!canBuy || current}
    >
      {current ? "Current plan" : label}
    </BuyButton>
  );

  return (
    <section aria-labelledby="plans-heading" id="plans" className="@container flex flex-col gap-4 scroll-mt-8">
      <div className="flex flex-col gap-1">
        <h2 id="plans-heading" className="text-base font-medium">
          Plans
        </h2>
        <p className="text-sm text-muted-foreground">
          {!billingEnabled
            ? "Checkout is not available right now."
            : canManage
              ? `Pay securely with ${MERCHANT_OF_RECORD}. Credits arrive as soon as the payment clears.`
              : "Only workspace owners and admins can buy plans."}
        </p>
      </div>
      {/* Three across only when the section itself is wide; next to the sidebar on tablets they stack. */}
      <ul data-billing-plan-list="" className="stagger-in grid gap-4 @2xl:grid-cols-3">
        <PlanCard
          planId={proPlanId}
          highlights={PLAN_HIGHLIGHTS.pro_monthly}
          featured
          current={hasActiveSubscription}
          toggle={<IntervalToggle value={interval} onChange={setProInterval} />}
          note={interval === "yearly" ? proYearlySavingsLabel() : "Cancel any time"}
          action={buy(proPlanId, "Start Pro", hasActiveSubscription)}
        />
        <PlanCard
          planId="starter"
          offer={offer}
          highlights={PLAN_HIGHLIGHTS.starter}
          current={currentPlanId === "starter"}
          action={buy("starter", "Buy Starter", currentPlanId === "starter")}
        />
        <PlanCard
          planId="agency"
          highlights={PLAN_HIGHLIGHTS.agency}
          current={currentPlanId === "agency"}
          action={buy("agency", "Buy Agency", currentPlanId === "agency")}
        />
      </ul>
      <div className="flex flex-col gap-3 rounded-lg border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-medium">Top up</h3>
          <p className="text-sm text-muted-foreground">
            <span className="num">100</span> more leads for <span className="num">{formatMoney(getPlan("topup").priceCents)}</span>,
            on any plan.
          </p>
        </div>
        <BuyButton planId="topup" variant="outline" disabled={!canBuy}>
          Buy 100 leads
        </BuyButton>
      </div>
    </section>
  );
}
