import { expect, test } from "@playwright/test";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user and seeded data. Only the seeded lead with a finished scan is opened.
const STATE = `e2e/.auth/back-nav-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let scannedLeadId = "";

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "back-nav");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    const seeded = await seedCompletedSearchWithLeads(pool, workspaceId, user.id);
    scannedLeadId = seeded.leadIds[0];
  } finally {
    await pool.end();
  }
});

test.describe("back navigation", () => {
  test("returns to the leads list with its search kept", async ({ page }) => {
    await page.goto("/leads");
    await page.getByRole("searchbox", { name: "Search leads" }).fill("crust");
    await expect(page).toHaveURL(/\/leads\?q=crust/);
    await page.getByRole("link", { name: "Crust & Crumb Bakery" }).click();
    await expect(page).toHaveURL(new RegExp(`/leads/${scannedLeadId}`));

    await page.getByRole("link", { name: "Back to Leads" }).click();
    await expect(page).toHaveURL(/\/leads\?q=crust/);
    await expect(page.getByRole("searchbox", { name: "Search leads" })).toHaveValue("crust");
    await expect(page.getByText("1 of 3 leads")).toBeVisible();
  });

  test("names the page it goes back to", async ({ page }) => {
    await page.goto("/overview");
    await page.goto(`/leads/${scannedLeadId}`);
    // A direct visit has no Scout page before it in this tab's trail, so it goes to the parent.
    const back = page.getByRole("link", { name: "Back to Leads" });
    await expect(back).toHaveAttribute("href", "/leads");
    await back.click();
    await expect(page).toHaveURL(/\/leads$/);
  });

  test("goes back to whichever Scout page came before", async ({ page }) => {
    await page.goto("/searches");
    await page.getByRole("link", { name: /New search/ }).first().click();
    await expect(page).toHaveURL(/\/searches\/new/);
    await page.getByRole("link", { name: "Back to Searches" }).click();
    await expect(page).toHaveURL(/\/searches$/);
  });

  test("shows breadcrumbs on desktop", async ({ page }) => {
    await page.goto(`/leads/${scannedLeadId}`);
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs.getByRole("link", { name: "Leads" })).toBeVisible();
    await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Crust & Crumb Bakery");
  });

  test("hides breadcrumbs on a phone but keeps the back link", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/leads/${scannedLeadId}`);
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeHidden();
    await expect(page.getByRole("link", { name: "Back to Leads" })).toBeVisible();
  });

  test("settings sub-pages go back to Settings", async ({ page }) => {
    await page.goto("/settings/profile");
    await expect(page.getByRole("link", { name: "Back to Settings" })).toBeVisible();
    await page.goto("/settings");
    await expect(page.getByRole("link", { name: /^Back to/ })).toHaveCount(0);
  });
});

test.describe("back navigation on public pages", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("help articles and legal pages go back to their parent", async ({ page }) => {
    await page.goto("/help/credits");
    await expect(page.getByRole("link", { name: "Back to Help center" })).toBeVisible();
    await page.goto("/privacy");
    await expect(page.getByRole("link", { name: "Back to Home" })).toBeVisible();
  });
});
