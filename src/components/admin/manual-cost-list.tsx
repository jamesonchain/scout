"use client";

import { Megaphone, Trash2 } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { deleteCostAction } from "@/app/(app)/admin/costs/actions";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { MANUAL_COST_LABELS, type ManualCostCategory } from "@/config/admin";
import type { ManualCostEntry } from "@/lib/admin/profit";
import { formatMoneyExact } from "@/lib/format";

/** Costs entered by hand, newest first. Removing one hides it at once and restores it if the server refuses. */
export function ManualCostList({ costs }: { costs: ManualCostEntry[] }) {
  const [shown, hide] = useOptimistic(costs, (state, id: string) => state.filter((cost) => cost.id !== id));
  const [, startTransition] = useTransition();

  const remove = (cost: ManualCostEntry) =>
    startTransition(async () => {
      hide(cost.id);
      const result = await deleteCostAction(cost.id);
      if (result.ok) toast.success(result.message ?? "Cost removed.");
      else toast.error(result.error ?? "Could not remove that cost.");
    });

  return (
    <section aria-labelledby="manual-costs-heading" className="flex flex-col gap-4">
      <h2 id="manual-costs-heading" className="text-base font-medium">
        Costs entered by hand
      </h2>
      {shown.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No outside costs yet"
          description="Add ads, marketing, tools or hosting you paid for, so net profit tells the whole story."
          action={
            <Button asChild size="sm" variant="outline">
              <a href="#cost-description">Add a cost</a>
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-[10px] border">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">Date</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Category</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Description</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Amount</th>
                <th scope="col" className="px-4 py-2.5">
                  <span className="sr-only">Remove</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {shown.map((cost) => (
                <tr key={cost.id}>
                  <td className="num px-4 py-2.5 whitespace-nowrap">{cost.incurredOn}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    {MANUAL_COST_LABELS[cost.category as ManualCostCategory] ?? cost.category}
                  </td>
                  <td className="px-4 py-2.5">{cost.description}</td>
                  <td className="num px-4 py-2.5 text-right whitespace-nowrap">
                    {formatMoneyExact(cost.amountCents, cost.currency)}
                  </td>
                  <td className="px-2 py-1.5 text-right">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove ${cost.description}`}
                      onClick={() => remove(cost)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
