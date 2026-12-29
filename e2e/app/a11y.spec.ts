import { test } from "@playwright/test";
import { expectAccessible } from "../support/axe";
import { seedReport } from "../support/seed-reports";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user with a finished search, scanned leads and a shared report, so
// tables, the lead profile and the report have real content to check.
const STATE = `e2e/.auth/a11y-${process.pid}.json`;
test.use({ storageState: STATE, reducedMotion: "reduce" });

const pages: Record<string, string> = {
  overview: "/overview",
  searches: "/searches",
  "new search": "/searches/new",
  leads: "/leads",
  pipeline: "/pipeline",
  "general settings": "/settings",
  profile: "/settings/profile",
  team: "/settings/team",
  branding: "/settings/branding",
  outreach: "/settings/outreach",
  billing: "/settings/billing",
};

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "a11y");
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
    pages["lead quote"] = `/leads/${leadIds[0]}/quote`;
    pages["shared report"] = `/r/${slug}`;
  } finally {
    await pool.end();
  }
});

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });
    test("every app screen meets WCAG AA", async ({ page }) => {
      test.setTimeout(120_000);
      for (const [name, path] of Object.entries(pages)) {
        await test.step(name, async () => {
          await page.goto(path);
          await page.waitForLoadState("networkidle");
          await expectAccessible(page);
        });
      }
    });
  });
}
