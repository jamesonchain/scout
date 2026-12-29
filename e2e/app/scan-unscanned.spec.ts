import { expect, test, type Page } from "@playwright/test";
import { scannableE2eDomain, seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

/**
 * An unscanned lead with a website can be scanned: from its Scan button on
 * the Leads page, and by opening its page, which starts the first scan. No
 * "no website" error shows for either. The offline server answers every
 * scan from recordings, so the .com sites are never contacted.
 */
const STATE = `e2e/.auth/scan-unscanned-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let leadIds: string[] = [];

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "scan-unscanned");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    ({ leadIds } = await seedCompletedSearchWithLeads(pool, workspaceId, user.id));
    // Rose City Rolls and Hearth Loaf Co: unscanned, each with a public website.
    for (const leadId of [leadIds[1], leadIds[2]]) {
      const domain = scannableE2eDomain();
      await pool.query(
        `update businesses set domain = $1, website = $2 where id = (select business_id from leads where id = $3)`,
        [domain, `https://www.${domain}`, leadId],
      );
    }
  } finally {
    await pool.end();
  }
});

const noWebsiteError = (page: Page) => page.getByText(/no website to scan|can.t scan this website/i);

test("the Scan button on an unscanned lead with a website scans it", async ({ page }) => {
  await page.goto("/leads");
  await page.waitForLoadState("networkidle");
  const row = page.getByRole("row").filter({ hasText: "Rose City Rolls" });
  await expect(row).toContainText("Not scanned");
  await row.hover();
  await row.getByRole("button", { name: "Scan Rose City Rolls" }).click();

  // The scan runs from the recordings and the row gets its score.
  await expect(async () => {
    await page.reload();
    await expect(page.getByRole("row").filter({ hasText: "Rose City Rolls" })).not.toContainText(/Not scanned|Scanning/, { timeout: 2_000 });
  }).toPass({ timeout: 45_000 });
  await expect(noWebsiteError(page)).toHaveCount(0);
});

test("opening an unscanned lead with a website starts its scan without an error", async ({ page }) => {
  await page.goto(`/leads/${leadIds[2]}`);
  await expect(page.getByText(/Starting the website scan|Scanning scout-e2e-|Website health/).first()).toBeVisible();
  await expect(noWebsiteError(page)).toHaveCount(0);
  await expect(page.getByText("Website health").first()).toBeVisible({ timeout: 45_000 });
  await expect(noWebsiteError(page)).toHaveCount(0);
});
