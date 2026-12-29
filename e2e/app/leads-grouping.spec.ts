import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import type { Pool } from "pg";
import { E2E_BUSINESS_DOMAIN, seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user, three searches: bakeries in Portland yesterday, dentists in
// Austin today (which found one of the bakeries again), and florists in
// Leeds on 23 December 2026. Nothing is scanned or paid for. The browser
// runs in Lagos time so the day labels and times are fixed.
const STATE = `e2e/.auth/leads-grouping-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE, timezoneId: "Africa/Lagos" });

async function seedSearch(
  pool: Pool,
  input: { workspaceId: string; userId: string; niche: string; location: string; createdAt: string },
): Promise<string> {
  const searchId = `srch_e2e${randomUUID().replace(/-/g, "").slice(0, 16)}`;
  await pool.query(
    `insert into searches (id, workspace_id, created_by_id, niche, location, radius_km, status, progress, result_count, completed_at, created_at)
     values ($1, $2, $3, $4, $5, 10, 'completed', 100, 1, $6::timestamptz, $6::timestamptz)`,
    [searchId, input.workspaceId, input.userId, input.niche, input.location, input.createdAt],
  );
  return searchId;
}

async function seedLead(
  pool: Pool,
  input: { workspaceId: string; searchId: string; name: string; category: string },
): Promise<string> {
  const suffix = randomUUID().replace(/-/g, "").slice(0, 12);
  const domain = `${input.name.toLowerCase().replace(/[^a-z]+/g, "")}-${suffix}.${E2E_BUSINESS_DOMAIN}`;
  await pool.query(
    `insert into businesses (id, name, domain, website, category, source, source_id)
     values ($1, $2, $3, $4, $5, 'context_dev', $6)`,
    [`biz_e2e${suffix}`, input.name, domain, `https://${domain}`, input.category, `e2e:group:${suffix}`],
  );
  await pool.query(`insert into leads (id, workspace_id, business_id, search_id) values ($1, $2, $3, $4)`, [
    `lead_e2e${suffix}`,
    input.workspaceId,
    `biz_e2e${suffix}`,
    input.searchId,
  ]);
  await pool.query(`insert into search_results (search_id, lead_id, rank, distance_km, via) values ($1, $2, 0, 1.2, 'maps')`, [
    input.searchId,
    `lead_e2e${suffix}`,
  ]);
  return `lead_e2e${suffix}`;
}

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "leads-grouping");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    const bakeries = await seedCompletedSearchWithLeads(pool, workspaceId, user.id);
    await pool.query(`update searches set created_at = now() - interval '1 day' where id = $1`, [bakeries.searchId]);

    const dentists = await seedSearch(pool, {
      workspaceId,
      userId: user.id,
      niche: "Dentists",
      location: "Austin, TX",
      createdAt: new Date().toISOString(),
    });
    await seedLead(pool, { workspaceId, searchId: dentists, name: "Smile Studio Austin", category: "Dentist" });
    // The dentists search found Rose City Rolls again: still one lead.
    await pool.query(`insert into search_results (search_id, lead_id, rank, distance_km, via) values ($1, $2, 1, 3.0, 'maps')`, [
      dentists,
      bakeries.leadIds[1],
    ]);

    const florists = await seedSearch(pool, {
      workspaceId,
      userId: user.id,
      niche: "Florists",
      location: "Leeds",
      createdAt: "2026-12-23T10:15:00Z",
    });
    await seedLead(pool, { workspaceId, searchId: florists, name: "Petal & Stem Leeds", category: "Florist" });
  } finally {
    await pool.end();
  }
});

const table = (page: Page) => page.getByRole("table");
const leadRows = (page: Page) => table(page).getByRole("row").filter({ has: page.locator('a[href^="/leads/"]') });
const dayHeaders = (page: Page) => table(page).locator("th[scope=colgroup]");

test("groups leads under the day and search that found them, newest first", async ({ page }) => {
  await page.goto("/leads");
  await expect(dayHeaders(page)).toHaveText([
    /^Today\s*1 search · 2 leads$/,
    /^Yesterday\s*1 search · 2 leads$/,
    /^Wednesday, 23 December 2026\s*1 search · 1 lead$/,
  ]);

  const dentists = table(page).locator("th[scope=rowgroup]").filter({ hasText: "Dentists in Austin, TX" });
  await expect(dentists).toContainText("2 leads");
  await expect(dentists).toContainText("1 also found by an earlier search");
  await expect(dentists.getByRole("link", { name: /Open search/ })).toHaveAttribute("href", /^\/searches\/srch_/);

  const florists = table(page).locator("th[scope=rowgroup]").filter({ hasText: "Florists in Leeds" });
  await expect(florists).toContainText("11:15");
  await expect(florists).toContainText("1 lead");
});

test("lists a business found by two searches once, under the latest", async ({ page }) => {
  await page.goto("/leads");
  await expect(leadRows(page)).toHaveCount(5);
  await expect(leadRows(page).filter({ hasText: "Rose City Rolls" })).toHaveCount(1);
  const bakeries = table(page).locator("th[scope=rowgroup]").filter({ hasText: "Bakeries in Portland, OR" });
  await expect(bakeries).toContainText("2 leads");

  // Filtering by the older search still finds it there.
  await page.goto("/leads?search=" + (await bakeries.getByRole("link", { name: /Open search/ }).getAttribute("href"))!.split("/").pop());
  await expect(leadRows(page).filter({ hasText: "Rose City Rolls" })).toHaveCount(1);
});

test("a search folds away and opens again", async ({ page }) => {
  await page.goto("/leads");
  const toggle = table(page).getByRole("button", { name: "Dentists in Austin, TX" });
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(table(page).getByRole("link", { name: "Smile Studio Austin" })).toBeVisible();

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(table(page).getByRole("link", { name: "Smile Studio Austin" })).toBeHidden();
  await expect(table(page).getByRole("link", { name: "Petal & Stem Leeds" })).toBeVisible();

  await toggle.click();
  await expect(table(page).getByRole("link", { name: "Smile Studio Austin" })).toBeVisible();
});

test("day headers stick under the table header while scrolling", async ({ page }) => {
  await page.goto("/leads");
  await expect(dayHeaders(page).first()).toHaveCSS("position", "sticky");
});

test("days, searches and leads read as three clear levels", async ({ page }) => {
  await page.goto("/leads");
  const day = dayHeaders(page).nth(1);
  const dayLabel = day.locator("span").first();
  const search = table(page).locator("th[scope=rowgroup]").first();
  const searchTitle = search.getByRole("button").first();
  const leadName = leadRows(page).first().getByRole("link").first();

  const px = (value: string) => Number.parseFloat(value);
  const size = async (target: typeof day) => px(await target.evaluate((el) => getComputedStyle(el).fontSize));
  const weight = async (target: typeof day) => Number(await target.evaluate((el) => getComputedStyle(el).fontWeight));
  expect(await size(dayLabel)).toBeGreaterThanOrEqual(24);
  expect(await weight(dayLabel)).toBeGreaterThanOrEqual(700);
  expect(await size(searchTitle)).toBeLessThan(await size(dayLabel));
  expect(await weight(searchTitle)).toBe(500);
  expect(await size(leadName)).toBeLessThanOrEqual(await size(searchTitle));

  // About 40px of space above a later day, a divider under it, a solid background, and the search indented.
  expect(px(await day.evaluate((el) => getComputedStyle(el).paddingTop))).toBe(40);
  expect(px(await day.evaluate((el) => getComputedStyle(el).borderBottomWidth))).toBeGreaterThanOrEqual(1);
  expect(await day.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toMatch(/rgba\(.*, 0\)|transparent/);
  expect(px(await search.evaluate((el) => getComputedStyle(el).paddingLeft))).toBeGreaterThan(
    px(await day.evaluate((el) => getComputedStyle(el).paddingLeft)),
  );
});

test("sorting by a column lists every lead flat, and Group by search brings the sections back", async ({ page }) => {
  await page.goto("/leads");
  const group = page.getByRole("button", { name: "Group by search" });
  await expect(group).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("columnheader", { name: "Business" }).getByRole("button").click();
  await expect(group).toHaveAttribute("aria-pressed", "false");
  await expect(dayHeaders(page)).toHaveCount(0);
  await expect(page).toHaveURL(/group=off/);
  await expect(leadRows(page)).toHaveCount(5);
  await expect(leadRows(page).first()).toContainText("Crust & Crumb Bakery");

  await group.click();
  await expect(group).toHaveAttribute("aria-pressed", "true");
  await expect(dayHeaders(page)).toHaveCount(3);
  await expect(page).not.toHaveURL(/group=off/);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("cards are grouped the same way, with sticky day headings", async ({ page }) => {
    await page.goto("/leads");
    const days = page.getByRole("heading", { level: 2 }).filter({ hasText: /^(Today|Yesterday|Wednesday)/ });
    await expect(days).toHaveText([/^Today\s*1 search · 2 leads$/, /^Yesterday/, /^Wednesday, 23 December 2026\s*1 search · 1 lead$/]);
    expect(Number.parseFloat(await days.first().locator("span").first().evaluate((el) => getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(24);
    await expect(days.first()).toHaveCSS("position", "sticky");

    const toggle = page.getByRole("button", { name: "Florists in Leeds" });
    await toggle.click();
    await expect(page.getByRole("link", { name: "Petal & Stem Leeds" })).toBeHidden();
  });
});
