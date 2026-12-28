import type { Metadata } from "next";
import { CheckoutCancelled } from "@/components/billing/checkout-cancelled";
import { CheckoutReturn } from "@/components/billing/checkout-return";
import { CurrentPlan } from "@/components/billing/current-plan";
import { OrderHistory } from "@/components/billing/order-history";
import { PlanPicker } from "@/components/billing/plan-picker";
import { PurchaseWelcome } from "@/components/billing/purchase-welcome";
import { PLANS } from "@/config/plans";
import { planWelcome, type PaidPlanWelcomeId } from "@/content/plan-welcome";
import { ACTIVE_SUBSCRIPTION_STATUSES } from "@/lib/billing/resolve-plan";
import { cachedLaunchOffer } from "@/server/billing/launch-offer";
import { getBillingOverview, getCheckoutOrder } from "@/server/billing/queries";
import { canManageWorkspace } from "@/server/workspaces/settings";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Billing" };

const CHECKOUT_ID = /^[\w-]{1,100}$/;

export default async function BillingSettingsPage({ searchParams }: PageProps<"/settings/billing">) {
  const params = await searchParams;
  const { workspace, role } = await requireWorkspace();
  const [billing, launchOffer] = await Promise.all([getBillingOverview(workspace.id), cachedLaunchOffer()]);
  const canManage = canManageWorkspace(role);

  const checkoutId = typeof params.checkout_id === "string" && CHECKOUT_ID.test(params.checkout_id) ? params.checkout_id : null;
  const order = checkoutId ? await getCheckoutOrder(workspace.id, checkoutId) : null;
  const recorded = order !== null;
  // Once the payment is recorded, the buyer gets a welcome to what they bought.
  const boughtPlan = PLANS.find((p) => p.id === order?.planId && p.id !== "trial");
  const hasActiveSubscription = (ACTIVE_SUBSCRIPTION_STATUSES as readonly (string | null)[]).includes(
    billing.subscriptionStatus,
  );

  return (
    <div className="flex flex-col gap-8">
      {checkoutId ? <CheckoutReturn key={checkoutId} checkoutId={checkoutId} recorded={recorded} /> : null}
      {checkoutId && order && boughtPlan ? (
        <PurchaseWelcome
          key={`welcome-${checkoutId}`}
          welcome={planWelcome(boughtPlan.id as PaidPlanWelcomeId)}
          credits={order.credits || boughtPlan.credits}
          balance={billing.credits.balance}
        />
      ) : null}
      {!checkoutId && params.checkout === "cancelled" ? <CheckoutCancelled /> : null}
      {params.invoice === "unavailable" ? (
        <p role="status" className="rounded-[10px] border bg-card px-4 py-3 text-sm text-muted-foreground">
          That invoice is still being prepared. Try again in a minute.
        </p>
      ) : null}
      <CurrentPlan
        planId={billing.planId}
        subscriptionStatus={billing.subscriptionStatus}
        cancelAtPeriodEnd={billing.cancelAtPeriodEnd}
        renewsAt={billing.planRenewsAt}
        credits={billing.credits}
        canManage={canManage}
        hasBillingAccount={billing.hasBillingAccount}
      />
      <PlanPicker
        launchOffer={launchOffer}
        currentPlanId={billing.planId}
        hasActiveSubscription={hasActiveSubscription}
        canManage={canManage}
        billingEnabled={billing.billingEnabled}
      />
      <OrderHistory orders={billing.orders} />
    </div>
  );
}
