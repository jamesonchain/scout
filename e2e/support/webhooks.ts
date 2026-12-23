import { randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";
import { TEST_WEBHOOK_SECRET, signWebhook } from "../../src/test/sign-webhook";
import { E2E_PRODUCTS } from "./billing-env";

type Plan = keyof typeof E2E_PRODUCTS;

const PRICES: Record<Plan, number> = { starter: 2900, pro_monthly: 4900, pro_yearly: 39000, agency: 14900, topup: 1900 };

/** Posts a webhook signed like Polar's to the app. Reuse an id to send the same delivery again. */
export async function sendPolarWebhook(
  request: APIRequestContext,
  type: string,
  data: Record<string, unknown>,
  options: { id?: string; secret?: string } = {},
) {
  const body = JSON.stringify({ type, timestamp: new Date().toISOString(), data });
  const headers = signWebhook(body, options.secret ?? TEST_WEBHOOK_SECRET, { id: options.id });
  return request.post("/api/webhooks/polar", { data: body, headers: { ...headers, "content-type": "application/json" } });
}

/** A paid Polar order for a plan, bought by a workspace. */
export function orderData(input: {
  workspaceId: string;
  plan: Plan;
  orderId?: string;
  /** The checkout the order came from, e.g. one the app started. */
  checkoutId?: string;
  refundedCents?: number;
  subscriptionId?: string | null;
  billingReason?: string;
}) {
  const id = input.orderId ?? `e2e_order_${randomUUID()}`;
  return {
    id,
    status: "paid",
    paid: true,
    net_amount: PRICES[input.plan],
    tax_amount: 0,
    total_amount: PRICES[input.plan],
    refunded_amount: input.refundedCents ?? 0,
    currency: "usd",
    billing_reason: input.billingReason ?? (input.subscriptionId ? "subscription_create" : "purchase"),
    customer_id: `e2e_cus_${input.workspaceId}`,
    product_id: E2E_PRODUCTS[input.plan],
    subscription_id: input.subscriptionId ?? null,
    checkout_id: input.checkoutId ?? `e2e_chk_${id}`,
    metadata: { workspace_id: input.workspaceId },
    customer: { id: `e2e_cus_${input.workspaceId}`, external_id: input.workspaceId, email: "buyer@e2e.scout.test" },
  };
}

/** A Polar subscription in a given state. */
export function subscriptionData(input: {
  workspaceId: string;
  subscriptionId: string;
  plan: "pro_monthly" | "pro_yearly";
  status: string;
  cancelAtPeriodEnd?: boolean;
  periodEnd?: string;
}) {
  return {
    id: input.subscriptionId,
    status: input.status,
    cancel_at_period_end: input.cancelAtPeriodEnd ?? false,
    current_period_end: input.periodEnd ?? new Date(Date.now() + 30 * 86_400_000).toISOString(),
    customer_id: `e2e_cus_${input.workspaceId}`,
    product_id: E2E_PRODUCTS[input.plan],
    metadata: {},
    customer: { id: `e2e_cus_${input.workspaceId}`, external_id: input.workspaceId },
  };
}
