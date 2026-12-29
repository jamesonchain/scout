import { expect, test } from "@playwright/test";
import {
  SEEDED_SCORE,
  seedCompletedSearch,
  seedFailedSearch,
  workspaceIdFor,
} from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user so seeded searches never show up in other specs. No test here
// starts a real search: that would call paid providers.
const STATE = `e2e/.auth/searches-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let completedId = "";
let failedId = "";

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "searches");
  // The first visit provisions the workspace the seeds attach to.
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    completedId = await seedCompletedSearch(pool, workspaceId, user.id, { scannableSites: true });
    failedId = await seedFailedSearch(pool, workspaceId, user.id);
  } finally {
    await pool.end();
  }
});

test.describe("searches", () => {
  test("the new search form validates before starting anything", async ({ page }) => {
    await page.goto("/searches/new");
    await page.getByLabel("Niche", { exact: true }).fill("");
    await page.getByLabel("Location").fill("");
    await page.getByRole("button", { name: "Find businesses" }).click();
    await expect(page.locator("#niche-error")).toHaveText("Niche must be at least 2 characters.");
    await expect(page.locator("#location-error")).toHaveText("Location must be at least 2 characters.");
    await expect(page).toHaveURL(/\/searches\/new$/);
  });

  test("niche suggestions fill the niche field", async ({ page }) => {
    await page.goto("/searches/new");
    await page.getByRole("group", { name: "Suggested niches" }).getByRole("button", { name: "Roofers" }).click();
    await expect(page.getByLabel("Niche", { exact: true })).toHaveValue("Roofers");
  });

  test("a completed search lists its businesses nearest first", async ({ page }) => {
    await page.goto(`/searches/${completedId}`);
    await expect(page.getByRole("heading", { name: "Bakeries in Portland, OR" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "3 businesses, nearest first" })).toBeVisible();
    const rows = page.getByRole("table").getByRole("row");
    await expect(rows.nth(1)).toContainText("Crust & Crumb Bakery");
    await expect(rows.nth(1)).toContainText("0.4 km");
    await expect(rows.nth(1)).toContainText("Google Maps");
    await expect(rows.nth(3)).toContainText("Hearth Loaf Co");
    await expect(rows.nth(3)).toContainText("Web");
    await expect(page.getByRole("button", { name: "Run again" })).toBeVisible();
  });

  test("scanned leads show their Opportunity Score and the rest can be scanned", async ({ page }) => {
    await page.goto(`/searches/${completedId}`);
    const rows = page.getByRole("table").getByRole("row");
    await expect(rows.nth(1)).toContainText(String(SEEDED_SCORE));
    await expect(rows.nth(2).getByRole("button", { name: "Scan website" })).toBeVisible();
    await expect(rows.nth(3).getByRole("button", { name: "Scan website" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Scan all 2" })).toBeVisible();
  });

  test("a failed search explains why and offers a retry", async ({ page }) => {
    await page.goto(`/searches/${failedId}`);
    await expect(page.getByRole("heading", { name: "This search failed" })).toBeVisible();
    await expect(page.getByText(`We couldn't find "Atlantis".`, { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Run again" }).first()).toBeVisible();
  });

  test("the searches list links to each search and to a new one", async ({ page }) => {
    await page.goto("/searches");
    await expect(page.getByText("Bakeries in Portland, OR")).toBeVisible();
    await page.getByRole("link", { name: "New search" }).click();
    await expect(page).toHaveURL(/\/searches\/new$/);
  });

  test("the command menu starts a new search", async ({ page }) => {
    await page.goto("/overview");
    const dialog = page.getByRole("dialog", { name: "Command menu" });
    await expect(async () => {
      await page.keyboard.press("ControlOrMeta+k");
      await expect(dialog).toBeVisible({ timeout: 1000 });
    }).toPass();
    await dialog.getByPlaceholder("Type a command or search…").fill("new search");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/searches\/new$/);
  });
});
