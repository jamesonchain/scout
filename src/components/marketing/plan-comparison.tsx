import { Check, ChevronDown, Minus } from "lucide-react";
import { canExportLeads, getPlan, type PlanDefinition, type PlanId } from "@/config/plans";
import { formatNumber } from "@/lib/format";
import { planPriceParts } from "@/lib/pricing";

const COLUMNS: { id: PlanId; title: string }[] = [
  { id: "trial", title: "Free trial" },
  { id: "starter", title: "Starter" },
  { id: "pro_monthly", title: "Pro" },
  { id: "agency", title: "Agency" },
];

type Cell = string | boolean;

/** Rows of the comparison, each read from the plan config. */
export const COMPARISON_ROWS: { label: string; value: (plan: PlanDefinition) => Cell }[] = [
  {
    label: "Price",
    value: (plan) => {
      if (plan.priceCents === 0) return "Free";
      if (plan.id === "pro_monthly") {
        const yearly = planPriceParts(getPlan("pro_yearly"));
        const monthly = planPriceParts(plan);
        return `${monthly.amount}${monthly.suffix} or ${yearly.amount}${yearly.suffix}`;
      }
      const price = planPriceParts(plan);
      return `${price.amount} ${price.suffix}`;
    },
  },
  {
    label: "Leads",
    value: (plan) => (plan.interval === "monthly" ? `${formatNumber(plan.credits)} every month` : formatNumber(plan.credits)),
  },
  { label: "Seats", value: (plan) => formatNumber(plan.seats) },
  { label: "Worldwide business search, free", value: () => true },
  { label: "Public contact details", value: () => true },
  { label: "Website scans and Opportunity Score", value: () => true },
  { label: "Shareable audit reports and PDF", value: () => true },
  { label: "Redesign preview", value: () => true },
  { label: "Outreach email drafts", value: () => true },
  { label: "Pipeline", value: () => true },
  { label: "CRM export (HubSpot, Pipedrive, Sheets)", value: (plan) => canExportLeads(plan.id) },
  { label: "Proposals with online accept", value: (plan) => plan.features.proposals },
  { label: "White label reports", value: (plan) => plan.features.whiteLabel },
  { label: "No Scout watermark", value: (plan) => !plan.features.watermark },
];

function CellValue({ value }: { value: Cell }) {
  if (value === true) {
    return (
      <>
        <Check className="mx-auto size-4 text-success" aria-hidden="true" />
        <span className="sr-only">Included</span>
      </>
    );
  }
  if (value === false) {
    return (
      <>
        <Minus className="mx-auto size-4 text-muted-foreground/60" aria-hidden="true" />
        <span className="sr-only">Not included</span>
      </>
    );
  }
  return <span className="num">{value}</span>;
}

/** Side by side plan comparison, generated from the plan config. */
export function PlanComparison() {
  const plans = COLUMNS.map((column) => ({ ...column, plan: getPlan(column.id) }));
  const mobilePlans = [...plans].sort((a, b) => Number(b.id.startsWith("pro_")) - Number(a.id.startsWith("pro_")));
  return (
    <>
      <div className="flex flex-col gap-3 md:hidden" aria-label="Plan comparison">
        {mobilePlans.map(({ id, title, plan }) => (
          <details key={id} className="overflow-hidden rounded-2xl border bg-card">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 font-medium marker:hidden">
              {title}
              <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </summary>
            <dl className="divide-y border-t px-4">
              {COMPARISON_ROWS.map((row) => (
                <div key={row.label} className="flex min-h-14 items-center justify-between gap-4 py-3">
                  <dt className="text-sm text-muted-foreground">{row.label}</dt>
                  <dd className="num shrink-0 text-right"><CellValue value={row.value(plan)} /></dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
      </div>
      <div
        role="region"
        aria-label="Plan comparison"
        tabIndex={0}
        className="relative hidden overflow-x-auto rounded-lg border focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:block"
      >
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <caption className="sr-only">What each plan includes</caption>
        <thead>
          <tr className="border-b bg-muted/40">
            <th scope="col" className="px-4 py-3 text-left font-medium">
              Plan
            </th>
            {plans.map(({ id, title }) => (
              <th key={id} scope="col" className="px-4 py-3 text-center font-medium">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {COMPARISON_ROWS.map((row) => (
            <tr key={row.label} className="border-b last:border-b-0">
              <th scope="row" className="px-4 py-3 text-left font-normal text-muted-foreground">
                {row.label}
              </th>
              {plans.map(({ id, plan }) => (
                <td key={id} className="px-4 py-3 text-center">
                  <CellValue value={row.value(plan)} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </>
  );
}
