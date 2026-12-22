import type { Pool } from "@neondatabase/serverless";
import { randomBytes } from "node:crypto";

export const SEEDED_SUBJECTS = [
  "Crust & Crumb on phones",
  "Two quick fixes for your bakery site",
  "Your menu page loads slowly",
  "A free audit of crustandcrumb",
  "Noticed something on your site",
];

export const SEEDED_RECIPIENT = "hello@crustandcrumb.test";

/**
 * Seeds a complete set of outreach drafts for a lead, as if the AI had
 * written them, and gives the business an email address so the mailto
 * link has a recipient. No AI call runs.
 */
export async function seedOutreach(pool: Pool, input: { workspaceId: string; leadId: string; userId: string }) {
  await pool.query(
    `update businesses set email = $2 where id = (select business_id from leads where id = $1)`,
    [input.leadId, SEEDED_RECIPIENT],
  );
  const id = () => `draft_e2e${randomBytes(8).toString("hex")}`;
  const bodies = {
    friendly: "Hi there,\n\nFriendly draft about the bakery site.\n\nBest,\nErin Tester",
    direct: "Hi there,\n\nDirect draft: the site is slow on phones.\n\nBest,\nErin Tester",
    expert: "Hi there,\n\nExpert draft: largest contentful paint is 6 seconds.\n\nBest,\nErin Tester",
  };
  for (const [tone, body] of Object.entries(bodies)) {
    await pool.query(
      `insert into email_drafts (id, workspace_id, lead_id, created_by_id, kind, tone, subject, subject_options, body)
       values ($1, $2, $3, $4, 'initial', $5, $6, $7, $8)`,
      [id(), input.workspaceId, input.leadId, input.userId, tone, SEEDED_SUBJECTS[0], JSON.stringify(SEEDED_SUBJECTS), body],
    );
  }
  for (const [kind, body] of [
    ["follow_up_1", "Hi there,\n\nFollowing up on the audit.\n\nBest,\nErin Tester"],
    ["follow_up_2", "Hi there,\n\nClosing the loop.\n\nBest,\nErin Tester"],
  ]) {
    await pool.query(
      `insert into email_drafts (id, workspace_id, lead_id, created_by_id, kind, subject, body)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [id(), input.workspaceId, input.leadId, input.userId, kind, `Re: ${SEEDED_SUBJECTS[0]}`, body],
    );
  }
}

export async function draftBodies(pool: Pool, leadId: string): Promise<{ kind: string; subject: string; body: string }[]> {
  const { rows } = await pool.query(`select kind, subject, body from email_drafts where lead_id = $1 order by kind, tone`, [
    leadId,
  ]);
  return rows;
}
