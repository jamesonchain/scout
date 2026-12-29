import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import type { Pool } from "pg";
import { E2E_BUSINESS_DOMAIN, seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

/**
 * Visual snapshots of the signed in app: the Leads page hierarchy (day,
 * search, leads) and the dashboard, each with motion and with reduced
 * motion, in light and dark. Motion snapshots are taken once the short
 * entrance animations have settled, so they show the final state. The browser runs in Lagos time; the clock
 * times of today's and yesterday's searches change every run, so they are
 * masked. Refresh after a deliberate design change with:
 *   pnpm playwright test e2e/app/app-visual.spec.ts --update-snapshots
 */
const STATE = `e2e/.auth/app-visual-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE, timezoneId: "Africa/Lagos" });

async function seedSearch(pool: Pool, workspaceId: string, userId: string, niche: string, location: string, createdAt: string) {
  const searchId = `srch_e2e${randomUUID().replace(/-/g, "").slice(0, 16)}`;
  await pool.query(
    `insert into searches (id, workspace_id, created_by_id, niche, location, radius_km, status, progress, result_count, completed_at, created_at)
     values ($1, $2, $3, $4, $5, 10, 'completed', 100, 1, $6::timestamptz, $6::timestamptz)`,
    [searchId, workspaceId, userId, niche, location, createdAt],
  );
  return searchId;
}

async function seedLead(pool: Pool, workspaceId: string, searchId: string, name: string, category: string, rank = 0) {
  const suffix = randomUUID().replace(/-/g, "").slice(0, 12);
  const domain = `${name.toLowerCase().replace(/[^a-z]+/g, "")}-${suffix}.${E2E_BUSINESS_DOMAIN}`;
  await pool.query(
    `insert into businesses (id, name, domain, website, category, source, source_id) values ($1, $2, $3, $4, $5, 'context_dev', $6)`,
    [`biz_e2e${suffix}`, name, domain, `https://${domain}`, category, `e2e:visual:${suffix}`],
  );
  await pool.query(`insert into leads (id, workspace_id, business_id, search_id) values ($1, $2, $3, $4)`, [
    `lead_e2e${suffix}`,
    workspaceId,
    `biz_e2e${suffix}`,
    searchId,
  ]);
  await pool.query(`insert into search_results (search_id, lead_id, rank, distance_km, via) values ($1, $2, $3, 1.2, 'maps')`, [
    searchId,
    `lead_e2e${suffix}`,
    rank,
  ]);
}

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "app-visual");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    const bakeries = await seedCompletedSearchWithLeads(pool, workspaceId, user.id);
    await pool.query(`update searches set created_at = now() - interval '1 day' where id = $1`, [bakeries.searchId]);
    const now = Date.now();
    const dentists = await seedSearch(pool, workspaceId, user.id, "Dentists", "Austin, TX", new Date(now - 60_000).toISOString());
    await seedLead(pool, workspaceId, dentists, "Smile Studio Austin", "Dentist");
    await seedLead(pool, workspaceId, dentists, "Bright Bite Dental", "Dentist", 1);
    const plumbers = await seedSearch(pool, workspaceId, user.id, "Plumbers", "Manchester", new Date(now - 120_000).toISOString());
    await seedLead(pool, workspaceId, plumbers, "Pipe & Co Manchester", "Plumber");
    const florists = await seedSearch(pool, workspaceId, user.id, "Florists", "Leeds", "2026-12-23T10:15:00Z");
    await seedLead(pool, workspaceId, florists, "Petal & Stem Leeds", "Florist");
  } finally {
    await pool.end();
  }
});

/** Lets entrance motion finish and fonts load before a snapshot. */
async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}

/** What changes from run to run: clock times, seeded domains (random suffixes), relative times and the chart's dates. */
const options = (page: Page) => ({
  animations: "disabled" as const,
  caret: "hide" as const,
  mask: [
    page.locator("[data-search-time]"),
    page.getByText(/e2e-scout\.example/),
    page.locator("time"),
    page.locator("[data-widget=activity_chart] .recharts-wrapper"),
    page.locator("[data-widget=recent_activity] li"),
  ],
  maxDiffPixelRatio: 0.01,
});

for (const motion of ["motion", "reduced"] as const) {
  for (const scheme of ["light", "dark"] as const) {
    test.describe(`${motion}, ${scheme}`, () => {
      test.use({ reducedMotion: motion === "reduced" ? "reduce" : "no-preference", colorScheme: scheme });

      test("leads page hierarchy", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto("/leads");
        await expect(page.locator("th[scope=colgroup]")).toHaveCount(3);
        await settle(page);
        await expect(page.locator("main")).toHaveScreenshot(`leads-${motion}-${scheme}.png`, options(page));
      });

      test("dashboard", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto("/overview");
        await expect(page.getByRole("region", { name: "Leads found" })).toContainText("7");
        await settle(page);
        await expect(page.locator("main")).toHaveScreenshot(`dashboard-${motion}-${scheme}.png`, options(page));
      });

      test("leads page hierarchy on a phone", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto("/leads");
        await expect(page.getByRole("heading", { level: 2, name: /^Today/ })).toBeVisible();
        await settle(page);
        await expect(page.locator("main")).toHaveScreenshot(`leads-phone-${motion}-${scheme}.png`, options(page));
      });
    });
  }
}
