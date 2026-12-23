import { expect, test, type Page } from "@playwright/test";
import { seedCompletedSearchWithLeads, SEEDED_SCORE, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user: a brand new workspace, then the overview's widgets are
// customized, saved per user and checked after a reload.
const STATE = `e2e/.auth/dashboard-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.skip(({ isMobile }) => isMobile, "the phone layout is checked here with a narrow viewport");
test.use({ storageState: STATE });

let userId = "";
let workspaceId = "";

async function withPool<T>(fn: (pool: import("pg").Pool) => Promise<T>): Promise<T> {
  const { pool } = createTestAuth();
  try {
    return await fn(pool);
  } finally {
    await pool.end();
  }
}

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "dashboard");
  userId = user.id;
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();
  workspaceId = await withPool((pool) => workspaceIdFor(pool, user.id));
});

const dashboard = (page: Page) => page.getByRole("region", { name: "Dashboard" });
const order = (page: Page) => page.locator("[data-widget]").evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-widget")));
const options = (page: Page, title: string) => page.getByRole("button", { name: `${title} options` });

async function openOverview(page: Page) {
  await page.goto("/overview");
  await page.waitForLoadState("networkidle");
}

test("a new workspace starts empty and points to the first search", async ({ page }) => {
  await openOverview(page);
  await expect(page.getByRole("heading", { name: "Find your first leads" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start a search" }).first()).toHaveAttribute("href", "/searches/new");
  // No sample prospects: every list widget is empty.
  const top = dashboard(page).getByRole("region", { name: "Top opportunities" });
  await expect(top.getByText("Scan leads to see whose websites need you most.")).toBeVisible();
  expect(await withPool(async (pool) => (await pool.query(`select count(*)::int as n from leads where workspace_id = $1`, [workspaceId])).rows[0].n)).toBe(0);
});

test("shows the default widgets in order", async ({ page }) => {
  await openOverview(page);
  expect(await order(page)).toEqual([
    "leads_found",
    "revenue_won",
    "pipeline_value",
    "credits_left",
    "top_opportunities",
    "next_steps_due",
    "reports_viewed",
    "recent_activity",
    "activity_chart",
  ]);
  // Editing controls stay hidden until Customize.
  await expect(page.getByRole("button", { name: "Move Leads found" })).toHaveCount(0);
});

test("removes, resizes, moves and adds widgets, and keeps them after a reload", async ({ page }) => {
  await openOverview(page);
  await page.getByRole("button", { name: "Customize" }).click();

  await options(page, "Pipeline value").click();
  await page.getByRole("menuitem", { name: "Remove" }).click();
  await expect(dashboard(page).getByRole("region", { name: "Pipeline value" })).toHaveCount(0);

  await options(page, "Leads found").click();
  await page.getByRole("menuitemradio", { name: "Large" }).click();
  const grid = await page
    .locator("[data-widget]")
    .first()
    .evaluate((node) => node.parentElement!.getBoundingClientRect().width);
  const leads = await page.locator('[data-widget="leads_found"]').boundingBox();
  expect(leads!.width).toBeGreaterThan(grid * 0.95);

  await options(page, "Credits left").click();
  await page.getByRole("menuitem", { name: "Move earlier" }).click();
  await expect.poll(() => order(page)).toEqual([
    "leads_found",
    "credits_left",
    "revenue_won",
    "top_opportunities",
    "next_steps_due",
    "reports_viewed",
    "recent_activity",
    "activity_chart",
  ]);

  await page.getByRole("button", { name: "Add widget" }).click();
  await page.getByRole("menuitem", { name: /Pipeline value/ }).click();
  await expect.poll(async () => (await order(page)).at(-1)).toBe("pipeline_value");
  await page.getByRole("button", { name: "Done" }).click();

  const expected = [
    { id: "leads_found", size: "lg" },
    { id: "credits_left", size: "sm" },
    { id: "revenue_won", size: "sm" },
    { id: "top_opportunities", size: "md" },
    { id: "next_steps_due", size: "md" },
    { id: "reports_viewed", size: "md" },
    { id: "recent_activity", size: "md" },
    { id: "activity_chart", size: "lg" },
    { id: "pipeline_value", size: "sm" },
  ];
  await expect
    .poll(() =>
      withPool(async (pool) => (await pool.query(`select widgets from dashboard_layouts where user_id = $1`, [userId])).rows[0]?.widgets),
    )
    .toEqual(expected);

  await openOverview(page);
  expect(await order(page)).toEqual(expected.map((widget) => widget.id));
});

test("moves a widget with the keyboard", async ({ page }) => {
  await openOverview(page);
  await page.getByRole("button", { name: "Customize" }).click();
  const handle = page.getByRole("button", { name: "Move Revenue won" });
  await handle.focus();
  await page.keyboard.press("Space");
  // The sensor listens a tick after pick up: press until the widget moves.
  await expect(async () => {
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("status").filter({ hasText: "Revenue won is in the place of Credits left." })).toBeAttached({
      timeout: 1_500,
    });
  }).toPass({ timeout: 15_000 });
  await page.keyboard.press("Space");
  await expect.poll(async () => (await order(page)).slice(0, 3)).toEqual(["leads_found", "revenue_won", "credits_left"]);
});

test("phones show one column", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openOverview(page);
  const lefts = await page.locator("[data-widget]").evaluateAll((nodes) => nodes.map((n) => Math.round(n.getBoundingClientRect().left)));
  expect(new Set(lefts).size).toBe(1);
});

test("reset brings back the default widgets", async ({ page }) => {
  await openOverview(page);
  await page.getByRole("button", { name: "Customize" }).click();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect.poll(() => order(page)).toEqual([
    "leads_found",
    "revenue_won",
    "pipeline_value",
    "credits_left",
    "top_opportunities",
    "next_steps_due",
    "reports_viewed",
    "recent_activity",
    "activity_chart",
  ]);
  expect(
    await withPool(async (pool) => (await pool.query(`select 1 from dashboard_layouts where user_id = $1`, [userId])).rowCount),
  ).toBe(0);
});

test("with leads, the first run prompt goes and widgets fill in", async ({ page }) => {
  await withPool((pool) => seedCompletedSearchWithLeads(pool, workspaceId, userId));
  await openOverview(page);
  await expect(page.getByRole("heading", { name: "Find your first leads" })).toHaveCount(0);
  const top = dashboard(page).getByRole("region", { name: "Top opportunities" });
  await expect(top.getByRole("link", { name: /Crust & Crumb Bakery/ })).toContainText(String(SEEDED_SCORE));
  await expect(dashboard(page).getByRole("region", { name: "Leads found" })).toContainText("3");
});
