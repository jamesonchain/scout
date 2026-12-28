import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import type { MemberRole } from "@/db/schema/members";
import { workspaces } from "@/db/schema/workspaces";
import type { PaidPlanId } from "@/config/billing";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { ACTIVE_SUBSCRIPTION_STATUSES } from "@/lib/billing/resolve-plan";
import { writeAudit } from "@/server/audit/log";
import { launchDiscountCode } from "@/server/billing/launch-offer";
import { getPaymentProvider } from "@/server/payments";
import { canManageWorkspace } from "@/server/workspaces/settings";

/** A billing problem with a message the user can act on. */
export class BillingError extends Error {}

const SUBSCRIPTION_PLANS: readonly PaidPlanId[] = ["pro_monthly", "pro_yearly"];

type Actor = { id: string; role: MemberRole; email: string; name: string | null };

function billingUrl(query = "") {
  return `${siteConfig.url}${routes.settingsBilling}${query}`;
}

/**
 * Starts a hosted checkout for a plan and returns the URL to send the buyer
 * to. Owners and admins only. Credits arrive by webhook once the payment
 * clears, never from this call.
 */
export async function startCheckout(input: { workspaceId: string; actor: Actor; planId: PaidPlanId }) {
  if (!canManageWorkspace(input.actor.role)) throw new BillingError("Only workspace owners and admins can buy plans.");
  const provider = getPaymentProvider();
  if (!provider) throw new BillingError("Billing is not set up yet. Try again soon.");

  if (SUBSCRIPTION_PLANS.includes(input.planId)) {
    const [workspace] = await db
      .select({ status: workspaces.subscriptionStatus })
      .from(workspaces)
      .where(eq(workspaces.id, input.workspaceId));
    if ((ACTIVE_SUBSCRIPTION_STATUSES as readonly (string | null)[]).includes(workspace?.status ?? null)) {
      throw new BillingError("You already have Pro. Change or cancel it from Manage subscription.");
    }
  }

  // Starter's launch price, while it lasts (see src/config/launch-offer.ts).
  const discountCode = launchDiscountCode(input.planId);
  const checkout = await provider.createCheckout({
    planId: input.planId,
    workspaceId: input.workspaceId,
    userId: input.actor.id,
    customerEmail: input.actor.email,
    customerName: input.actor.name,
    // Polar fills in {CHECKOUT_ID} (Creem adds checkout_id itself), so the
    // billing page can wait for that payment.
    successUrl: billingUrl("?checkout_id={CHECKOUT_ID}"),
    // The back link in checkout: says nothing was charged and offers a way home.
    returnUrl: billingUrl("?checkout=cancelled"),
    discountCode,
  });

  await writeAudit({
    action: "billing.checkout_started",
    workspaceId: input.workspaceId,
    actorId: input.actor.id,
    targetType: "checkout",
    targetId: checkout.id,
    metadata: { planId: input.planId, provider: provider.name, launchPrice: Boolean(discountCode) },
  });
  return checkout.url;
}

/** A link to the provider's customer portal for subscriptions, cards and invoices. */
export async function openBillingPortal(input: { workspaceId: string; role: MemberRole }) {
  if (!canManageWorkspace(input.role)) throw new BillingError("Only workspace owners and admins can manage billing.");
  const provider = getPaymentProvider();
  if (!provider) throw new BillingError("Billing is not set up yet. Try again soon.");
  const [workspace] = await db
    .select({ customerId: workspaces.billingCustomerId })
    .from(workspaces)
    .where(eq(workspaces.id, input.workspaceId));
  if (!workspace?.customerId) throw new BillingError("There is nothing to manage until you buy a plan.");
  return provider.createPortalUrl({ workspaceId: input.workspaceId, returnUrl: billingUrl(), customerId: workspace.customerId });
}
