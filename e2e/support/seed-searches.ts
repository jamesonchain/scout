import type { Pool } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";

/** Domain suffix for seeded businesses, so cleanup never touches real cache rows. */
export const E2E_BUSINESS_DOMAIN = "e2e-scout.example";

const id = (prefix: string) => `${prefix}_e2e${randomUUID().replace(/-/g, "").slice(0, 16)}`;

/** The workspace a test user owns (provisioned on their first app visit). */
export async function workspaceIdFor(pool: Pool, userId: string): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(`select id from workspaces where owner_id = $1 limit 1`, [userId]);
  if (!rows[0]) throw new Error(`No workspace for ${userId}; visit the app first`);
  return rows[0].id;
}

/** Seeds a completed search with three businesses, nearest first. */
export async function seedCompletedSearch(pool: Pool, workspaceId: string, userId: string) {
  const searchId = id("srch");
  await pool.query(
    `insert into searches (id, workspace_id, created_by_id, niche, location, radius_km, status, progress, result_count, source_counts, completed_at)
     values ($1, $2, $3, 'Bakeries', 'Portland, OR', 10, 'completed', 100, 3, '{"maps":2,"search":1}', now())`,
    [searchId, workspaceId, userId],
  );
  const businesses = [
    { name: "Crust & Crumb Bakery", rating: 4.8, reviews: 212, distance: 0.4, via: "maps" },
    { name: "Rose City Rolls", rating: 4.5, reviews: 88, distance: 2.1, via: "maps" },
    { name: "Hearth Loaf Co", rating: null, reviews: null, distance: null, via: "search" },
  ];
  for (const [rank, b] of businesses.entries()) {
    const businessId = id("biz");
    const leadId = id("lead");
    const domain = `${b.name.toLowerCase().replace(/[^a-z]+/g, "")}-${randomUUID().slice(0, 6)}.${E2E_BUSINESS_DOMAIN}`;
    await pool.query(
      `insert into businesses (id, name, domain, website, category, rating, review_count, source, source_id)
       values ($1, $2, $3, $4, 'Bakery', $5, $6, 'context_dev', $7)`,
      [businessId, b.name, domain, `https://${domain}`, b.rating, b.reviews, `e2e:${rank}`],
    );
    await pool.query(`insert into leads (id, workspace_id, business_id, search_id) values ($1, $2, $3, $4)`, [
      leadId,
      workspaceId,
      businessId,
      searchId,
    ]);
    await pool.query(
      `insert into search_results (search_id, lead_id, rank, distance_km, via) values ($1, $2, $3, $4, $5)`,
      [searchId, leadId, rank, b.distance, b.via],
    );
  }
  return searchId;
}

/** Seeds a search that failed with a user facing message. */
export async function seedFailedSearch(pool: Pool, workspaceId: string, userId: string) {
  const searchId = id("srch");
  await pool.query(
    `insert into searches (id, workspace_id, created_by_id, niche, location, radius_km, status, error, completed_at)
     values ($1, $2, $3, 'Florists', 'Atlantis', 10, 'failed', $4, now())`,
    [searchId, workspaceId, userId, `We couldn't find "Atlantis". Try a city and region, like "Austin, TX".`],
  );
  return searchId;
}

/** Removes seeded businesses from the global cache (leads go with their workspace). */
export async function deleteSeededBusinesses(pool: Pool) {
  await pool.query(`delete from businesses where domain like $1`, [`%.${E2E_BUSINESS_DOMAIN}`]);
}
