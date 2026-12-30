import type { Pool } from "pg";
import { randomUUID } from "node:crypto";

/** Domain suffix for seeded businesses, so cleanup never touches real cache rows. */
export const E2E_BUSINESS_DOMAIN = "e2e-scout.example";

/**
 * A scannable website for a seeded business. ".example" isn't a public web
 * domain, so Scout won't scan those; a test that runs a scan uses a .com
 * starting with this prefix. Offline e2e scans read recorded responses, so
 * nothing is ever fetched from it.
 */
export const E2E_SCANNABLE_PREFIX = "scout-e2e-";
export const scannableE2eDomain = () => `${E2E_SCANNABLE_PREFIX}${randomUUID().replace(/-/g, "").slice(0, 12)}.com`;

const id = (prefix: string) => `${prefix}_e2e${randomUUID().replace(/-/g, "").slice(0, 16)}`;

/** The workspace a test user owns (provisioned on their first app visit). */
export async function workspaceIdFor(pool: Pool, userId: string): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(`select id from workspaces where owner_id = $1 limit 1`, [userId]);
  if (!rows[0]) throw new Error(`No workspace for ${userId}; visit the app first`);
  return rows[0].id;
}

/** Seeds a completed search with three businesses, nearest first. */
export async function seedCompletedSearch(pool: Pool, workspaceId: string, userId: string, options?: SeedOptions): Promise<string> {
  return (await seedCompletedSearchWithLeads(pool, workspaceId, userId, options)).searchId;
}

/**
 * scannableSites: give the two unscanned businesses public .com websites, so
 * their Scan buttons show (Scout won't scan .example). Only for tests that
 * expect to scan: opening such a lead's page starts its first scan.
 */
type SeedOptions = { scannableSites?: boolean };

/** Like seedCompletedSearch, also returning the lead ids in rank order. */
export async function seedCompletedSearchWithLeads(pool: Pool, workspaceId: string, userId: string, options: SeedOptions = {}) {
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
  const leadIds: string[] = [];
  for (const [rank, b] of businesses.entries()) {
    const businessId = id("biz");
    const leadId = id("lead");
    leadIds.push(leadId);
    const domain =
      options.scannableSites && rank > 0
        ? scannableE2eDomain()
        : `${b.name.toLowerCase().replace(/[^a-z]+/g, "")}-${randomUUID().slice(0, 6)}.${E2E_BUSINESS_DOMAIN}`;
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
    if (rank === 0) await seedCompletedScan(pool, { businessId, leadId, domain, opportunityScore: SEEDED_SCORE });
    await pool.query(
      `insert into search_results (search_id, lead_id, rank, distance_km, via) values ($1, $2, $3, $4, $5)`,
      [searchId, leadId, rank, b.distance, b.via],
    );
  }
  return { searchId, leadIds };
}

/** The Opportunity Score of the one seeded lead that has a finished scan. */
export const SEEDED_SCORE = 82;

/** Seeds a finished scan for a lead, so tests never trigger paid scans. */
async function seedCompletedScan(
  pool: Pool,
  input: { businessId: string; leadId: string; domain: string; opportunityScore: number },
) {
  const scanId = id("scan");
  await pool.query(
    `insert into scans (id, business_id, domain, url, status, opportunity_score, category_scores, completed_at, expires_at)
     values ($1, $2, $3, $4, 'completed', $5, '{"speed":20,"mobile":20,"seo":40}', now(), now() + interval '14 days')`,
    [scanId, input.businessId, input.domain, `https://${input.domain}`, input.opportunityScore],
  );
  await pool.query(`update leads set latest_scan_id = $1, opportunity_score = $2, unlocked_at = now() where id = $3`, [
    scanId,
    input.opportunityScore,
    input.leadId,
  ]);
  const issues = [
    ["mobile", "critical", "no_viewport_meta", "Not built for phones", "Phones show a shrunken desktop page.", "Rebuild the pages with a responsive layout."],
    ["conversion", "high", "no_click_to_call", "No tap to call link found", "Scout checked the homepage and found no tap to call link.", "Make the phone number a tap to call link."],
  ];
  for (const [index, [category, severity, code, title, description, fix]] of issues.entries()) {
    await pool.query(
      `insert into issues (id, scan_id, category, severity, code, title, description, fix, sort_order)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [id("iss"), scanId, category, severity, code, title, description, fix, index],
    );
  }
  await pool.query(
    `insert into brand_kits (id, business_id, domain, title, colors, fonts, socials)
     values ($1, $2, $3, 'Crust & Crumb Bakery', '[{"hex":"#b45309","role":"primary"}]', '[{"name":"Lora","usage":"h1, h2"}]', '[]')`,
    [id("brand"), input.businessId, input.domain],
  );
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
  await pool.query(`delete from businesses where domain like $1 or domain like $2`, [`%.${E2E_BUSINESS_DOMAIN}`, `${E2E_SCANNABLE_PREFIX}%.com`]);
}
