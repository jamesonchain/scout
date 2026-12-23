import { expect, test } from "@playwright/test";
import { seedReport } from "../support/seed-reports";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user with seeded data, so tables and the lead profile have content.
const STATE = `e2e/.auth/responsive-${process.pid}.json`;
test.use({ storageState: STATE });

const pages: Record<string, string> = {
  overview: "/overview",
  searches: "/searches",
  "new search": "/searches/new",
  leads: "/leads",
  pipeline: "/pipeline",
  settings: "/settings",
  team: "/settings/team",
  branding: "/settings/branding",
  billing: "/settings/billing",
};

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "responsive");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();
  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    const { searchId, leadIds } = await seedCompletedSearchWithLeads(pool, workspaceId, user.id);
    const { slug } = await seedReport(pool, { workspaceId, leadId: leadIds[0], userId: user.id });
    pages.search = `/searches/${searchId}`;
    pages["lead profile"] = `/leads/${leadIds[0]}`;
    pages["shared report"] = `/r/${slug}`;
  } finally {
    await pool.end();
  }
});

for (const [device, width] of [["phone", 390], ["tablet", 820]] as const) {
  test(`no screen scrolls sideways on a ${device}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    for (const [name, path] of Object.entries(pages)) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect.soft(scrollWidth, `${name} is wider than the screen`).toBeLessThanOrEqual(width);
    }
  });
}
