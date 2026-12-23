export type DueDeal = {
  id: string;
  workspaceId: string;
  /** The deal owner, or the workspace owner when the deal has none. */
  userId: string | null;
  email: string | null;
};

/**
 * One reminder per person per workspace, so each digest lists only that
 * workspace's deals and its costs land on the right workspace. Deals with
 * nobody to remind are left out.
 */
export function groupDueDeals<T extends DueDeal>(
  deals: T[],
): { userId: string; email: string; workspaceId: string; deals: T[] }[] {
  const groups = new Map<string, { userId: string; email: string; workspaceId: string; deals: T[] }>();
  for (const deal of deals) {
    if (!deal.userId || !deal.email) continue;
    const key = `${deal.userId}:${deal.workspaceId}`;
    const group = groups.get(key) ?? { userId: deal.userId, email: deal.email, workspaceId: deal.workspaceId, deals: [] };
    group.deals.push(deal);
    groups.set(key, group);
  }
  return [...groups.values()];
}
