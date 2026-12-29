import { type Page, expect, test } from "@playwright/test";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user, so the seeded search and lead belong to this file only.
const STATE = `e2e/.auth/way-home-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let searchId = "";
let leadId = "";

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "way-home");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const seeded = await seedCompletedSearchWithLeads(pool, await workspaceIdFor(pool, user.id), user.id);
    searchId = seeded.searchId;
    leadId = seeded.leadIds[0];
  } finally {
    await pool.end();
  }
});

async function expectDashboardLink(page: Page) {
  const dashboard = page.getByRole("navigation").getByRole("link", { name: "Dashboard" }).first();
  await expect(dashboard).toHaveAttribute("href", "/overview");
}

test.describe("way home in the app", () => {
  test("top level pages have Dashboard in the sidebar", async ({ page }) => {
    for (const path of ["/overview", "/searches", "/leads", "/pipeline", "/settings"]) {
      await test.step(path, async () => {
        await page.goto(path);
        await expectDashboardLink(page);
      });
    }
    await page.goto("/pipeline");
    await page.getByRole("navigation").getByRole("link", { name: "Dashboard" }).first().click();
    await expect(page).toHaveURL(/\/overview$/);
  });

  test("every inner page has a working back control", async ({ page }) => {
    const inner: [string, RegExp][] = [
      ["/searches/new", /\/searches$/],
      [`/searches/${searchId}`, /\/searches$/],
      [`/leads/${leadId}`, /\/leads$/],
      ["/settings/profile", /\/settings$/],
      ["/settings/team", /\/settings$/],
      ["/settings/branding", /\/settings$/],
      ["/settings/outreach", /\/settings$/],
      ["/settings/billing", /\/settings$/],
      ["/settings/notifications", /\/settings$/],
    ];
    for (const [path, parent] of inner) {
      await test.step(path, async () => {
        await page.goto(path);
        await expectDashboardLink(page);
        await page.getByRole("main").getByRole("link", { name: /^Back to / }).first().click();
        await expect(page).toHaveURL(parent);
      });
    }
  });

  test("leaving checkout offers home and the dashboard", async ({ page }) => {
    await page.goto("/settings/billing?checkout=cancelled");
    await expect(page.getByRole("status").filter({ hasText: "Checkout cancelled" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Go home" })).toHaveAttribute("href", "/");
    await page.getByRole("link", { name: "Go to dashboard" }).click();
    await expect(page).toHaveURL(/\/overview$/);
  });

  test("the 404 page offers the dashboard when signed in", async ({ page }) => {
    const response = await page.goto("/no-such-page-here");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("link", { name: "Go home" })).toHaveAttribute("href", "/");
    await page.getByRole("link", { name: "Go to dashboard" }).click();
    await expect(page).toHaveURL(/\/overview$/);
  });

  test("phones keep the dashboard and back one tap away", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/leads/${leadId}`);
    // The sidebar is closed on phones; the top bar's mark is the visible way to the dashboard.
    const dashboard = page.getByRole("link", { name: "Dashboard", exact: true }).filter({ visible: true });
    const back = page.getByRole("main").getByRole("link", { name: "Back to Leads" });
    for (const control of [dashboard, back]) {
      await expect(control).toBeVisible();
      // Rounded: a page still fading in can report 43.99999px for a 44px box.
      expect(Math.round((await control.boundingBox())?.height ?? 0)).toBeGreaterThanOrEqual(44);
    }
    await dashboard.click();
    await expect(page).toHaveURL(/\/overview$/);
  });
});
