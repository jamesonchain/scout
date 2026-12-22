import type { Pool } from "@neondatabase/serverless";

/** Reads a lead's deal with its stage key, for assertions. */
export async function dealForLead(
  pool: Pool,
  leadId: string,
): Promise<{ id: string; stage: string; valueCents: number; nextStep: string | null; wonAt: Date | null } | null> {
  const { rows } = await pool.query(
    `select d.id, s.key as stage, d.value_cents as "valueCents", d.next_step as "nextStep", d.won_at as "wonAt"
     from deals d join pipeline_stages s on s.id = d.stage_id where d.lead_id = $1 order by d.created_at desc limit 1`,
    [leadId],
  );
  return rows[0] ?? null;
}

/** Puts the workspace on a plan, e.g. to unlock proposals without a checkout. */
export async function setPlan(pool: Pool, workspaceId: string, planId: string) {
  await pool.query(`update workspaces set plan_id = $2 where id = $1`, [workspaceId, planId]);
}

export async function proposalForLead(pool: Pool, leadId: string): Promise<{ slug: string; status: string } | null> {
  const { rows } = await pool.query(
    `select slug, status from proposals where lead_id = $1 order by created_at desc limit 1`,
    [leadId],
  );
  return rows[0] ?? null;
}
