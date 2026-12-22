const longDate = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

/** One line about a subscription's state for the billing page, or null without one. */
export function subscriptionLine(input: {
  status: string | null;
  cancelAtPeriodEnd: boolean;
  renewsAt: Date | null;
}): { text: string; tone: "neutral" | "warning" | "danger" } | null {
  const { status, cancelAtPeriodEnd, renewsAt } = input;
  const date = renewsAt ? longDate.format(renewsAt) : null;
  switch (status) {
    case "active":
    case "trialing":
      if (cancelAtPeriodEnd) return { text: date ? `Ends on ${date}. It will not renew.` : "Ends at the end of this period.", tone: "warning" };
      return { text: date ? `Renews on ${date}.` : "Renews automatically.", tone: "neutral" };
    case "past_due":
      return { text: "The last payment failed. Update your card to keep Pro.", tone: "danger" };
    case "unpaid":
    case "incomplete":
    case "incomplete_expired":
      return { text: "The subscription was not paid. Start it again to get Pro back.", tone: "danger" };
    case "canceled":
      return { text: date ? `Ended on ${date}.` : "Ended.", tone: "neutral" };
    default:
      return null;
  }
}

/** Short label for an order's state in the order history. */
export function orderStatusLabel(order: {
  status: string;
  chargebackCents: number;
  disputeStatus: string | null;
}): { label: string; tone: "success" | "neutral" | "warning" | "danger" } {
  if (order.chargebackCents > 0) return { label: "Charged back", tone: "danger" };
  if (order.disputeStatus && order.disputeStatus !== "won" && order.disputeStatus !== "prevented") {
    return { label: "Disputed", tone: "warning" };
  }
  switch (order.status) {
    case "paid":
      return { label: "Paid", tone: "success" };
    case "partially_refunded":
      return { label: "Partly refunded", tone: "neutral" };
    case "refunded":
      return { label: "Refunded", tone: "neutral" };
    case "pending":
      return { label: "Pending", tone: "warning" };
    default:
      return { label: "Failed", tone: "danger" };
  }
}
