import "server-only";
import { handleDisputeChanged } from "@/server/billing/dispute-changed";
import { handleOrderPaid, type HandlerResult } from "@/server/billing/order-paid";
import { handleOrderRefunded } from "@/server/billing/order-refunded";
import { handleSubscriptionChanged } from "@/server/billing/subscription-changed";
import type { BillingEvent } from "@/server/payments/types";

/** Sends a billing event to its handler. */
export function processBillingEvent(provider: string, event: BillingEvent): Promise<HandlerResult> {
  switch (event.type) {
    case "order.paid":
      return handleOrderPaid(provider, event.order);
    case "order.refunded":
      return handleOrderRefunded(provider, event.refund);
    case "subscription.changed":
      return handleSubscriptionChanged(event.subscription);
    case "dispute.changed":
      return handleDisputeChanged(provider, event.dispute);
  }
}
