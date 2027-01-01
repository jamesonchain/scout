import { expect, test, type Page } from "@playwright/test";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user with one deal in Proposal, the stage before Won. Moving it to
// Won is the workspace's first win: confetti, a one time celebration and
// the totals rolling over.
const STATE = `e2e/.auth/pipeline-won-${process.pid}.json`;
const TITLE = "Crust & Crumb redesign";

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "pipeline-won");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    const { leadIds } = await seedCompletedSearchWithLeads(pool, workspaceId, user.id);
    const { rows } = await pool.query(`select id from pipeline_stages where workspace_id = $1 and name = 'Proposal'`, [workspaceId]);
    await pool.query(
      `insert into deals (id, workspace_id, lead_id, stage_id, owner_id, title, value_cents, position) values ($1, $2, $3, $4, $5, $6, 240000, 0)`,
      [`deal_e2ewon${Date.now()}`, workspaceId, leadIds[0], rows[0].id, user.id, TITLE],
    );
  } finally {
    await pool.end();
  }
});

const column = (page: Page, name: string) => page.getByRole("region", { name: new RegExp(`^${name}\\b`) });
const totals = (page: Page) => page.locator("dl").filter({ hasText: "Open pipeline" });

test("moving a deal to Won celebrates the first win once and rolls the totals", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(totals(page)).toContainText("Open pipeline$2,400");
  await expect(totals(page)).toContainText("Won$0");

  const card = column(page, "Proposal").getByRole("button", { name: new RegExp(TITLE) });
  await card.focus();
  const live = page.locator('[role="status"][aria-live="assertive"]').filter({ hasText: TITLE });
  await page.keyboard.press("Space");
  await expect(live).toHaveText(new RegExp(`Picked up ${TITLE}\\.|${TITLE} is over Proposal\\.`));
  await expect(async () => {
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText(`${TITLE} is over Won.`, { timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  // While the card is over Won, that column is marked as the drop target.
  await expect(column(page, "Won")).toHaveAttribute("data-drop-target", "");
  await page.keyboard.press("Space");

  await expect(column(page, "Won").getByRole("button", { name: new RegExp(TITLE) })).toBeVisible();
  await expect(page.getByText("Your first deal is won")).toBeVisible();
  await expect(totals(page)).toContainText("Won$2,400");
  await expect(totals(page)).toContainText("Open pipeline$0");

  // Coming back later does not celebrate again.
  await page.reload();
  await expect(column(page, "Won").getByRole("button", { name: new RegExp(TITLE) })).toBeVisible();
  await expect(page.getByText("Your first deal is won")).toHaveCount(0);
});
