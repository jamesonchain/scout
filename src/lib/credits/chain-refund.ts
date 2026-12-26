/** Ledger note on each credit given back for a chain lead. */
export const CHAIN_REFUND_NOTE = "Chain lead refund";

/** Ledger key of the refund for one chain lead; one per lead, ever. */
export const chainRefundKey = (leadId: string) => `chain:${leadId}`;

/** What the workspace owner reads in the bell. */
export function chainRefundMessage(credits: number): string {
  return `We refunded ${credits} ${credits === 1 ? "credit" : "credits"} for big chain leads. Scout now hides chains by default.`;
}

export type ChargedLead = { leadId: string; workspaceId: string; chain: string | null; alreadyRefunded: boolean };

/**
 * The chain leads still owed a credit, grouped by workspace: charged,
 * classified as a chain today, and not refunded before (as a chain or as
 * an unreachable lead). A lead charged twice in the ledger is refunded once.
 */
export function planChainRefunds(charged: ChargedLead[]): Map<string, string[]> {
  const plan = new Map<string, Set<string>>();
  for (const row of charged) {
    if (!row.chain || row.alreadyRefunded) continue;
    const leads = plan.get(row.workspaceId) ?? new Set<string>();
    leads.add(row.leadId);
    plan.set(row.workspaceId, leads);
  }
  return new Map([...plan].map(([workspaceId, leads]) => [workspaceId, [...leads]]));
}
