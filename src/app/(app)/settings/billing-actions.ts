"use server";

import { redirect } from "next/navigation";
import { isPaidPlanId } from "@/config/billing";
import { type ActionResult, fail } from "@/lib/action-result";
import { BillingError, openBillingPortal, startCheckout } from "@/server/billing/checkout";
import { isCheckoutRecorded } from "@/server/billing/queries";
import { requireWorkspace } from "@/server/workspaces/current";

/** Sends the buyer to the payment provider's checkout for a plan. */
export async function checkoutAction(planId: string, _: ActionResult | null): Promise<ActionResult> {
  if (!isPaidPlanId(planId)) return fail("Choose a plan to buy.");
  const { user, workspace, role } = await requireWorkspace();
  let url: string;
  try {
    url = await startCheckout({
      workspaceId: workspace.id,
      actor: { id: user.id, role, email: user.email, name: user.name },
      planId,
    });
  } catch (error) {
    if (error instanceof BillingError) return fail(error.message);
    throw error;
  }
  redirect(url);
}

/** Opens the payment provider's customer portal. */
export async function billingPortalAction(_: ActionResult | null): Promise<ActionResult> {
  const { workspace, role } = await requireWorkspace();
  let url: string;
  try {
    url = await openBillingPortal({ workspaceId: workspace.id, role });
  } catch (error) {
    if (error instanceof BillingError) return fail(error.message);
    throw error;
  }
  redirect(url);
}

/** Whether a checkout's payment has been recorded yet, for the return page. */
export async function checkoutRecordedAction(checkoutId: string): Promise<boolean> {
  const { workspace } = await requireWorkspace();
  return isCheckoutRecorded(workspace.id, checkoutId);
}
