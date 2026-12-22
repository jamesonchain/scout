import type { Pool } from "@neondatabase/serverless";
import { randomBytes } from "node:crypto";

/**
 * Seeds a public report for a lead's latest scan, without a redesign
 * preview (marked failed) so no AI call or image render ever runs.
 */
export async function seedReport(pool: Pool, input: { workspaceId: string; leadId: string; userId: string }) {
  const { rows } = await pool.query<{ latest_scan_id: string }>(`select latest_scan_id from leads where id = $1`, [
    input.leadId,
  ]);
  const scanId = rows[0]?.latest_scan_id;
  if (!scanId) throw new Error("Seed a scanned lead first");

  const suffix = randomBytes(9).toString("base64").replace(/[^0-9A-Za-z]/g, "x").slice(0, 12);
  const slug = `crust-and-crumb-bakery-${suffix}`;
  const reportId = `rpt_e2e${suffix}`;
  await pool.query(
    `insert into reports (id, workspace_id, lead_id, scan_id, created_by_id, slug, title, theme, preview_status, cta_name, cta_booking_url, watermark)
     values ($1, $2, $3, $4, $5, $6, 'Website audit for Crust & Crumb Bakery', '{"primary":"#b45309"}', 'failed', 'Erin Tester', 'https://cal.com/erin-tester', true)`,
    [reportId, input.workspaceId, input.leadId, scanId, input.userId, slug],
  );
  return { reportId, slug };
}

export async function reportViewCount(pool: Pool, reportId: string): Promise<number> {
  const { rows } = await pool.query<{ view_count: number }>(`select view_count from reports where id = $1`, [reportId]);
  return rows[0]?.view_count ?? -1;
}
