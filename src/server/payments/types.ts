import type { PaidPlanId } from "@/config/billing";

/**
 * Billing events Scout acts on, in the provider-neutral shape the billing
 * handlers use. A provider turns its own webhook payloads into these.
 */
export type BillingEvent =
  | { type: "order.paid"; order: PaidOrder }
  | { type: "order.refunded"; refund: OrderRefund }
  | { type: "subscription.changed"; subscription: SubscriptionState }
  | { type: "dispute.changed"; dispute: OrderDispute };

export type PaidOrder = {
  providerOrderId: string;
  providerCheckoutId: string | null;
  providerCustomerId: string;
  providerSubscriptionId: string | null;
  /** Our workspace id, passed to the provider at checkout. */
  workspaceId: string | null;
  /** The user who started the checkout, from checkout metadata. */
  userId: string | null;
  planId: PaidPlanId;
  billingReason: string | null;
  currency: string;
  /** What the customer paid before tax, in cents. */
  amountCents: number;
  taxCents: number;
  paidAt: Date;
};

export type OrderRefund = {
  providerOrderId: string;
  /** Total refunded on the order so far, in cents (before tax). */
  refundedCents: number;
};

export type SubscriptionState = {
  providerSubscriptionId: string;
  providerCustomerId: string;
  workspaceId: string | null;
  planId: PaidPlanId;
  status: string;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
};

export type OrderDispute = {
  providerOrderId: string;
  status: string;
  /** The disputed amount in cents, before tax. */
  amountCents: number;
  /** True once the dispute is lost and the money is gone. */
  lost: boolean;
};

export type CheckoutInput = {
  planId: PaidPlanId;
  workspaceId: string;
  userId: string;
  customerEmail: string;
  customerName: string | null;
  /** Where the provider sends the buyer after paying. */
  successUrl: string;
  /** Where the provider's back link goes. */
  returnUrl: string;
};

/** Thrown by verifyWebhook when a request was not signed by the provider. */
export class WebhookVerificationError extends Error {}

/**
 * Everything Scout needs from a payment provider. Polar implements it today;
 * a different provider only needs a new implementation of this interface.
 */
export interface PaymentProvider {
  readonly name: string;
  /** Starts a hosted checkout and returns the URL to send the buyer to. */
  createCheckout(input: CheckoutInput): Promise<{ id: string; url: string }>;
  /** A link to the provider's customer portal, where the buyer manages billing. */
  createPortalUrl(input: { workspaceId: string; returnUrl: string }): Promise<string>;
  /** A link to an order's invoice or receipt, or null when there is none yet. */
  getInvoiceUrl(providerOrderId: string): Promise<string | null>;
  /**
   * Verifies a webhook's signature and turns it into a billing event. Returns
   * the provider's event id and type, plus the event, or null when Scout does
   * not act on that type. Throws WebhookVerificationError for a bad signature.
   */
  parseWebhook(
    body: string,
    headers: Headers,
  ): Promise<{ eventId: string; type: string; payload: unknown; event: BillingEvent | null }>;
}
