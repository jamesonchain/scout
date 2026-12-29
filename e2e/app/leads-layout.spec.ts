import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { E2E_BUSINESS_DOMAIN, seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user: three bakeries from a bakery search, plus a travel agency the
// same search picked up, which is off niche. Nothing is scanned or paid for.
const STATE = `e2e/.auth/leads-layout-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "leads-layout");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    const { searchId, leadIds } = await seedCompletedSearchWithLeads(pool, workspaceId, user.id, { scannableSites: true });
    // The third bakery has no website and a phone; the second has a contact found.
    await pool.query(`update businesses set phone = '+1 503 555 0142' where id = (select business_id from leads where id = $1)`, [leadIds[1]]);
    const suffix = randomUUID().replace(/-/g, "").slice(0, 12);
    const businessId = `biz_e2e${suffix}`;
    const leadId = `lead_e2e${suffix}`;
    const domain = `wanderlust-${suffix}.${E2E_BUSINESS_DOMAIN}`;
    await pool.query(
      `insert into businesses (id, name, domain, website, category, source, source_id, raw)
       values ($1, 'Wanderlust Tours', $2, $3, 'Travel agency', 'context_dev', $4, '{"categories":["Travel agency","Tour operator","Bakery"]}')`,
      [businessId, domain, `https://${domain}`, `e2e:off:${suffix}`],
    );
    await pool.query(`insert into leads (id, workspace_id, business_id, search_id) values ($1, $2, $3, $4)`, [leadId, workspaceId, businessId, searchId]);
    await pool.query(`insert into search_results (search_id, lead_id, rank, distance_km, via) values ($1, $2, 3, 4.2, 'maps')`, [searchId, leadId]);
  } finally {
    await pool.end();
  }
});

const table = (page: import("@playwright/test").Page) => page.getByRole("table");
/** Rows that are leads, not the day and search headers. */
const leadRows = (page: import("@playwright/test").Page) =>
  table(page).getByRole("row").filter({ has: page.locator('a[href^="/leads/"]') });

test("hides off niche leads until asked, then flags them", async ({ page }) => {
  await page.goto("/leads");
  await expect(table(page).getByText("Wanderlust Tours")).toHaveCount(0);
  await expect(page.getByText("Hidden 1 off niche result, listed under another trade.")).toBeVisible();
  await page.getByRole("button", { name: "Show anyway" }).click();
  const row = table(page).getByRole("row", { name: /Wanderlust Tours/ });
  await expect(row.getByRole("img", { name: "Off niche" })).toBeVisible();
  await expect(page).toHaveURL(/offniche=1/);
  await page.getByRole("button", { name: "Hide them" }).click();
  await expect(table(page).getByText("Wanderlust Tours")).toHaveCount(0);
});

test("quick filters show totals and filter the table", async ({ page }) => {
  await page.goto("/leads");
  const filters = page.getByRole("group", { name: "Quick filters" });
  const all = filters.getByRole("button", { name: /All leads/ });
  await expect(all).toHaveAttribute("aria-pressed", "true");
  await expect(all).toContainText("3");

  await filters.getByRole("button", { name: /Contacts found/ }).click();
  await expect(filters.getByRole("button", { name: /Contacts found/ })).toHaveAttribute("aria-pressed", "true");
  await expect(all).toHaveAttribute("aria-pressed", "false");
  await expect(leadRows(page)).toHaveCount(1);
  await expect(table(page)).toContainText("Rose City Rolls");

  await all.click();
  await expect(leadRows(page)).toHaveCount(3);
});

test("an unscanned lead keeps the score's shape and offers a quiet scan button", async ({ page }) => {
  await page.goto("/leads");
  const row = table(page).getByRole("row", { name: /Rose City Rolls/ });
  await expect(row).toContainText("Not scanned");
  await row.hover();
  await expect(row.getByRole("button", { name: "Scan Rose City Rolls" })).toBeVisible();
});

test("phones get a card per lead instead of the table", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/leads");
  await expect(page.getByRole("table")).toBeHidden();
  // Grouped by search: one list of cards per search.
  const cards = page.getByRole("list", { name: "Leads from Bakeries in Portland, OR" });
  await expect(cards.getByRole("listitem")).toHaveCount(3);
  // The listed phone is a large Call button on the card.
  await expect(cards.getByRole("link", { name: "Call Rose City Rolls" })).toHaveAttribute("href", "tel:+15035550142");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
