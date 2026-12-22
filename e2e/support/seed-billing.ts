import type { Pool } from "pg";

/** The workspace's credit balance: the sum of its ledger. */
export async function creditBalance(pool: Pool, workspaceId: string): Promise<number> {
  const { rows } = await pool.query<{ balance: number }>(
    `select coalesce(sum(delta), 0)::int as balance from credit_ledger where workspace_id = $1`,
    [workspaceId],
  );
  return rows[0]?.balance ?? 0;
}

/** The workspace's plan and subscription fields. */
export async function workspaceBilling(
  pool: Pool,
  workspaceId: string,
): Promise<{ planId: string | null; subscriptionStatus: string | null; whiteLabel: boolean }> {
  const { rows } = await pool.query(
    `select plan_id as "planId", subscription_status as "subscriptionStatus", white_label as "whiteLabel"
     from workspaces where id = $1`,
    [workspaceId],
  );
  return rows[0];
}

/** How many times a webhook delivery was stored and how it ended. */
export async function webhookEvent(pool: Pool, eventId: string): Promise<{ status: string; attempts: number } | null> {
  const { rows } = await pool.query(`select status, attempts from webhook_events where event_id = $1`, [eventId]);
  return rows[0] ?? null;
}
