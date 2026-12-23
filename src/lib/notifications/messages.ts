import { routes } from "@/config/routes";

/** The words and link of one notification, before anyone's preferences apply. */
export type NotificationMessage = {
  title: string;
  body: string;
  href: string;
  dedupeKey?: string;
  pushTag?: string;
};

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

export function scanFinishedMessage(input: {
  scanId: string;
  leadId: string;
  businessName: string;
  opportunityScore: number | null;
  issues: number;
}): NotificationMessage {
  const score = input.opportunityScore === null ? "Scored" : `Opportunity score ${input.opportunityScore}`;
  return {
    title: `Scan finished: ${input.businessName}`,
    body: `${score} with ${plural(input.issues, "issue")} found.`,
    href: routes.lead(input.leadId),
    dedupeKey: `scan-finished:${input.scanId}:${input.leadId}`,
    // Bulk scans finish one after another: each push replaces the last on the device.
    pushTag: "scan_finished",
  };
}

export function reportOpenedMessage(input: { reportId: string; leadId: string; businessName: string }): NotificationMessage {
  return {
    title: `${input.businessName} opened your report`,
    body: "Now is a good time to follow up, while the audit is fresh.",
    href: routes.lead(input.leadId),
    dedupeKey: `report-opened:${input.reportId}`,
  };
}

export function replyLoggedMessage(input: {
  leadId: string;
  businessName: string;
  actorName: string | null;
}): NotificationMessage {
  return {
    title: `${input.businessName} replied`,
    body: `${input.actorName ?? "A teammate"} moved the deal to Replied.`,
    href: routes.lead(input.leadId),
  };
}

export function proposalAcceptedMessage(input: {
  proposalId: string;
  businessName: string;
  total: string;
  signerName: string;
}): NotificationMessage {
  return {
    title: `${input.businessName} accepted your proposal`,
    body: `${input.signerName} accepted ${input.total}. The deal is marked Won.`,
    href: routes.proposal(input.proposalId),
    dedupeKey: `proposal-accepted:${input.proposalId}`,
  };
}

export function paymentReceivedMessage(input: {
  orderId: string;
  productName: string;
  amount: string;
  credits: number;
}): NotificationMessage {
  return {
    title: `Payment received: ${input.productName}`,
    body:
      input.credits > 0
        ? `${input.amount} paid. ${plural(input.credits, "lead credit")} added to your workspace.`
        : `${input.amount} paid.`,
    href: routes.settingsBilling,
    dedupeKey: `payment-received:${input.orderId}`,
  };
}

/** One per workspace per day, however many unlocks happen while low. */
export function creditsLowMessage(input: { workspaceId: string; balance: number; day: string }): NotificationMessage {
  return {
    title: input.balance <= 0 ? "You're out of lead credits" : `${plural(input.balance, "lead credit")} left`,
    body:
      input.balance <= 0
        ? "Top up or upgrade to unlock and scan more leads."
        : "Top up or upgrade before you run out, so scans keep going.",
    href: routes.settingsBilling,
    dedupeKey: `credits-low:${input.workspaceId}:${input.day}`,
  };
}

/**
 * One digest per person per reminder run, listing every deal whose next step
 * is due. period names the run (e.g. "2026-12-23T09") so a retry of the same
 * run dedupes while a deal set due later that day still gets its own digest.
 */
export function nextStepDueMessage(input: {
  userId: string;
  period: string;
  deals: { businessName: string; nextStep: string | null }[];
}): NotificationMessage {
  const [first] = input.deals;
  const title =
    input.deals.length === 1 && first ? `Next step due: ${first.businessName}` : `${plural(input.deals.length, "next step")} due`;
  const body =
    input.deals.length === 1 && first
      ? first.nextStep || "Its next step is due today."
      : input.deals
          .slice(0, 3)
          .map((deal) => deal.businessName)
          .join(", ") + (input.deals.length > 3 ? ` and ${input.deals.length - 3} more.` : ".");
  return {
    title,
    body,
    href: routes.pipeline,
    dedupeKey: `next-step-due:${input.userId}:${input.period}`,
  };
}
