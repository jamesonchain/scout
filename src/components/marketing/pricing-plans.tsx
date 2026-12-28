"use client";

import { Check } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { LaunchPrice, LaunchTag, useLaunchOffer } from "@/components/billing/launch-price";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { PLAN_HIGHLIGHTS, TRIAL_HIGHLIGHTS } from "@/config/billing";
import type { LaunchOfferView } from "@/config/launch-offer";
import { getPlan, type PlanId } from "@/config/plans";
import { routes } from "@/config/routes";
import { formatNumber } from "@/lib/format";
import { planPriceParts, proYearlySavingsLabel } from "@/lib/pricing";
import { cn } from "@/lib/utils";

type Interval = "monthly" | "yearly";

const BILLING_LINK = `${routes.login}?next=${encodeURIComponent(routes.settingsBilling)}`;

function IntervalToggle({ value, onChange }: { value: Interval; onChange: (value: Interval) => void }) {
  const options: { value: Interval; label: string }[] = [
    { value: "monthly", label: "Monthly" },
    { value: "yearly", label: "Yearly" },
  ];
  return (
    <div role="radiogroup" aria-label="Pro billing period" className="inline-flex rounded-md border p-0.5 text-xs">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-[4px] px-2.5 py-1 font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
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
  title,
  highlights,
  note,
  cta,
  featured,
  toggle,
  offer,
}: {
  offer?: LaunchOfferView | null;
  planId: PlanId;
  title: string;
  highlights: readonly string[];
  note: string;
  cta: { label: string; href: string };
  featured?: boolean;
  toggle?: React.ReactNode;
}) {
  const plan = getPlan(planId);
  const price = planPriceParts(plan);
  return (
    <RevealItem
      as="li"
      aria-label={`${title} plan`}
      className={cn(
        "flex flex-col gap-6 rounded-[10px] border bg-card p-6",
        featured && "border-brand/60 ring-1 ring-brand/30",
      )}
    >
      <div className="flex min-h-7 items-center justify-between gap-2">
        <h3 className="font-medium">{title}</h3>
        {toggle}
      </div>
      <div className="flex flex-col gap-1">
        {/* Switching the Pro billing period slides the old price up and out, the new one in. */}
        <p className="relative flex items-baseline">
          <AnimatePresence mode="popLayout" initial={false}>
            <m.span
              key={plan.id}
              className="flex items-baseline gap-1"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {offer ? (
                <LaunchPrice offer={offer} listPriceCents={plan.priceCents} suffix={price.suffix} />
              ) : (
                <>
                  <span className="num text-4xl font-semibold tracking-tight">{price.amount}</span>
                  <span className="text-sm text-muted-foreground">{plan.priceCents === 0 ? "free" : price.suffix}</span>
                </>
              )}
            </m.span>
          </AnimatePresence>
        </p>
        {offer ? <LaunchTag offer={offer} /> : null}
        <p className="text-sm text-muted-foreground">{note}</p>
      </div>
      <ul className="flex flex-1 flex-col gap-2.5 text-sm">
        {highlights.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
      <Button asChild variant={featured ? "brand" : "outline"} size="lg" className="w-full">
        <Link href={cta.href}>{cta.label}</Link>
      </Button>
    </RevealItem>
  );
}

/**
 * Scout's plans for the marketing site. Every price, lead count and feature
 * comes from src/config/plans.ts and billing.ts, the same config the app's
 * billing page and the payment provider's products are built from.
 */
export function PricingPlans({ launchOffer }: { launchOffer?: LaunchOfferView | null }) {
  const [interval, setProInterval] = useState<Interval>("monthly");
  const offer = useLaunchOffer(launchOffer);
  const proPlanId = interval === "yearly" ? "pro_yearly" : "pro_monthly";
  const topup = getPlan("topup");

  return (
    <div className="flex flex-col gap-4">
      <RevealGroup as="ul" className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <PlanCard
          planId="trial"
          title="Free trial"
          highlights={TRIAL_HIGHLIGHTS}
          note="Try Scout on real leads"
          cta={{ label: "Start free", href: routes.signup }}
        />
        <PlanCard
          planId="starter"
          title="Starter"
          offer={offer}
          highlights={PLAN_HIGHLIGHTS.starter}
          note={`${formatNumber(getPlan("starter").credits)} leads, no subscription`}
          cta={{ label: "Get Starter", href: BILLING_LINK }}
        />
        <PlanCard
          planId={proPlanId}
          title="Pro"
          featured
          highlights={PLAN_HIGHLIGHTS.pro_monthly}
          note={interval === "yearly" ? proYearlySavingsLabel() : "Cancel any time"}
          toggle={<IntervalToggle value={interval} onChange={setProInterval} />}
          cta={{ label: "Get Pro", href: BILLING_LINK }}
        />
        <PlanCard
          planId="agency"
          title="Agency"
          highlights={PLAN_HIGHLIGHTS.agency}
          note={`${getPlan("agency").seats} seats, no subscription`}
          cta={{ label: "Get Agency", href: BILLING_LINK }}
        />
      </RevealGroup>
      <div className="flex flex-col gap-3 rounded-[10px] border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="font-medium">Top up</h3>
          <p className="text-sm text-muted-foreground">
            <span className="num">{formatNumber(topup.credits)}</span> more leads for{" "}
            <span className="num">{planPriceParts(topup).amount}</span>, on any plan. Credits never expire.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href={BILLING_LINK}>Buy a top up</Link>
        </Button>
      </div>
    </div>
  );
}
