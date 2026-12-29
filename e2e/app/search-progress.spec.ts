import { expect, test } from "@playwright/test";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user with no other searches, so this one is the workspace's first.
// The seeded search is put back to running, then finished from the test,
// the way the job runner would; nothing calls a provider.
const STATE = `e2e/.auth/search-progress-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let searchId = "";

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "search-progress");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    ({ searchId } = await seedCompletedSearchWithLeads(pool, workspaceId, user.id));
    await pool.query(
      `update searches set status = 'running', progress = 52, completed_at = null,
         progress_message = 'Searching for bakeries (area 5–8 of 12) · 23 found so far' where id = $1`,
      [searchId],
    );
  } finally {
    await pool.end();
  }
});

test("a running search shows its real steps and the count found so far, then marks the finish once", async ({ page }) => {
  await page.goto(`/searches/${searchId}`);
  const progress = page.getByRole("region", { name: "Search progress" });
  await expect(progress).toContainText("Searching for bakeries (area 5–8 of 12)");
  await expect(progress).toContainText(/23\s*found so far/);
  await expect(progress.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "52");
  await expect(progress.getByRole("listitem").filter({ hasText: "Finding the area" })).toContainText("(done)");
  await expect(progress.getByRole("listitem").filter({ hasText: "Finding businesses" })).toContainText("(in progress)");

  const { pool } = createTestAuth();
  try {
    await pool.query(
      `update searches set status = 'completed', progress = 100, progress_message = null, completed_at = now() where id = $1`,
      [searchId],
    );
  } finally {
    await pool.end();
  }

  await expect(page.getByRole("status").filter({ hasText: "Search done" })).toContainText("3 leads found");
  const celebration = page.getByRole("status").filter({ hasText: "Your first search is done" });
  await expect(celebration).toContainText("Scout found 3 leads");
  await expect(page.getByRole("link", { name: "Crust & Crumb Bakery" })).toBeVisible();
  await celebration.getByRole("button", { name: "Dismiss" }).click();
  await expect(celebration).toBeHidden();

  // Opening the finished search again shows the results without the moment.
  await page.reload();
  await expect(page.getByRole("link", { name: "Crust & Crumb Bakery" })).toBeVisible();
  await expect(page.getByText("Search done")).toHaveCount(0);
  await expect(page.getByText("Your first search is done")).toHaveCount(0);
});
