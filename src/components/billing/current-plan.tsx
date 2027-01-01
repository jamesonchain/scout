import { PortalButton } from "@/components/billing/portal-button";
import { CountUp } from "@/components/motion/count-up";
import { SettingsSection } from "@/components/settings/settings-section";
import { planDisplayName } from "@/config/plans";
import { subscriptionLine } from "@/lib/billing/status-copy";
import { cn } from "@/lib/utils";

type Props = {
  planId: string | null;
  subscriptionStatus: string | null;
  cancelAtPeriodEnd: boolean;
  renewsAt: Date | null;
  credits: { balance: number; granted: number; used: number };
  canManage: boolean;
  hasBillingAccount: boolean;
};

const TONE = {
  neutral: "text-muted-foreground",
  warning: "text-warning",
  danger: "text-danger",
} as const;

/** The workspace's plan, subscription state and credits. */
export function CurrentPlan({
  planId,
  subscriptionStatus,
  cancelAtPeriodEnd,
  renewsAt,
  credits,
  canManage,
  hasBillingAccount,
}: Props) {
  const line = subscriptionLine({ status: subscriptionStatus, cancelAtPeriodEnd, renewsAt });
  const stats = [
    { label: "Leads left", value: credits.balance },
    { label: "Used", value: credits.used },
    { label: "Granted", value: credits.granted },
  ];

  return (
    <SettingsSection
      title="Plan"
      description={planId ? "Credits from every purchase add up and never expire." : "You are on the free trial."}
      footer={canManage && hasBillingAccount ? <PortalButton /> : undefined}
    >
      <div className="flex flex-col gap-1">
        <p className="text-2xl font-semibold tracking-tight">{planDisplayName(planId)}</p>
        {line ? (
          <p className={cn("text-sm", TONE[line.tone])} role={line.tone === "danger" ? "alert" : undefined}>
            {line.text}
          </p>
        ) : null}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Credits remaining" aria-valuenow={Math.max(0, credits.balance)} aria-valuemin={0} aria-valuemax={Math.max(credits.granted, 1)}><div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, credits.granted ? Math.max(0, credits.balance) / credits.granted * 100 : 0)}%` }} /></div>
      <dl className="grid grid-cols-1 divide-y rounded-md border md:grid-cols-3 md:divide-x md:divide-y-0">
        {stats.map((stat) => (
          <div key={stat.label} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 md:min-h-0 md:flex-col md:items-start">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="num text-lg font-medium">
              <CountUp value={stat.value} />
            </dd>
          </div>
        ))}
      </dl>
    </SettingsSection>
  );
}
