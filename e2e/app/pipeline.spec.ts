import { expect, test, type Page } from "@playwright/test";
import { dealForLead, proposalForLead, setPlan } from "../support/seed-pipeline";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user. One seeded lead goes from New to Won through the board, the
// deal sheet, a proposal and the public accept page.
const STATE = `e2e/.auth/pipeline-${process.pid}.json`;
const BUSINESS = "Crust & Crumb Bakery";

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let leadId = "";
let workspaceId = "";

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "pipeline");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    workspaceId = await workspaceIdFor(pool, user.id);
    leadId = (await seedCompletedSearchWithLeads(pool, workspaceId, user.id)).leadIds[0];
  } finally {
    await pool.end();
  }
});

async function withPool<T>(fn: (pool: import("pg").Pool) => Promise<T>): Promise<T> {
  const { pool } = createTestAuth();
  try {
    return await fn(pool);
  } finally {
    await pool.end();
  }
}

const column = (page: Page, name: string) => page.getByRole("region", { name: new RegExp(`^${name}\\b`) });
const card = (page: Page) => page.getByRole("button", { name: new RegExp(BUSINESS) });

test("a new workspace sees an empty pipeline with one action", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(page.getByRole("heading", { name: "No deals yet" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to leads" })).toBeVisible();
});

test("adds a lead to the pipeline from its profile", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  await page.getByRole("button", { name: "Add to pipeline" }).click();
  await expect(page.getByText("Added to the pipeline")).toBeVisible();
  const details = page.getByRole("complementary", { name: "Lead details" });
  await expect(details.getByText("New", { exact: true })).toBeVisible();

  await page.goto("/pipeline");
  await expect(column(page, "New").getByRole("button", { name: new RegExp(BUSINESS) })).toBeVisible();
});

test("moves a deal with the keyboard", async ({ page }) => {
  await page.goto("/pipeline");
  await card(page).focus();
  // Each step waits for the screen reader announcement, as the sensor listens
  // for the next key only once the card is picked up.
  const live = page.getByRole("status").filter({ hasText: BUSINESS });
  await page.keyboard.press("Space");
  await expect(live).toHaveText(new RegExp(`Picked up ${BUSINESS}\\.|${BUSINESS} is over New\\.`));
  // The sensor starts listening a tick after the pick up announcement, so an
  // early arrow press can be lost: press again until the card moves.
  await expect(async () => {
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText(`${BUSINESS} is over Contacted.`, { timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await page.keyboard.press("Space");
  await expect(live).toHaveText(`${BUSINESS} dropped in Contacted.`);
  await expect(column(page, "Contacted").getByRole("button", { name: new RegExp(BUSINESS) })).toBeVisible();
  await expect.poll(() => withPool(async (pool) => (await dealForLead(pool, leadId))?.stage)).toBe("contacted");

  await page.reload();
  await expect(column(page, "Contacted").getByRole("button", { name: new RegExp(BUSINESS) })).toBeVisible();
});

test("edits the deal value and next step", async ({ page }) => {
  await page.goto("/pipeline");
  await card(page).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Deal value").fill("2,500");
  await sheet.getByLabel("Next step", { exact: true }).fill("Call about the audit");
  await sheet.getByLabel("Next step date").fill("2030-01-15");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Deal saved")).toBeVisible();
  await expect(card(page)).toContainText("$2,500");
  await expect(card(page)).toContainText("Call about the audit");

  const deal = await withPool((pool) => dealForLead(pool, leadId));
  expect(deal?.valueCents).toBe(250_000);
  expect(deal?.nextStep).toBe("Call about the audit");
});

test("proposals need a paid plan", async ({ page }) => {
  await page.goto("/pipeline");
  await card(page).click();
  await page.getByRole("dialog").getByRole("button", { name: "Create proposal" }).click();
  await expect(page.getByText("Proposals are part of Pro and Agency.")).toBeVisible();
});

test("builds and sends a proposal", async ({ page }) => {
  await withPool((pool) => setPlan(pool, workspaceId, "pro_monthly"));
  await page.goto("/pipeline");
  await card(page).click();
  await page.getByRole("dialog").getByRole("button", { name: "Create proposal" }).click();
  await expect(page).toHaveURL(/\/proposals\/prop_/);
  await expect(page.getByLabel("Title")).toHaveValue(`Website redesign for ${BUSINESS}`);

  await page.getByLabel("Item 1 price").fill("2,500");
  await page.getByLabel("Item 2 price").fill("500");
  await expect(page.getByText("$3,000").first()).toBeVisible();
  await page.getByRole("button", { name: "Send proposal" }).click();
  await expect(page.getByText(/Proposal sent\. The link is copied/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();

  await expect.poll(() => withPool(async (pool) => (await dealForLead(pool, leadId))?.stage)).toBe("proposal");
});

test.describe("the client", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("explains what is missing, then accepts the proposal", async ({ page }) => {
    const proposal = await withPool((pool) => proposalForLead(pool, leadId));
    await page.goto(`/p/${proposal?.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Website redesign for ${BUSINESS}`);
    await expect(page.getByRole("row", { name: /Total/ })).toContainText("$3,000");
    await expect.poll(() => withPool(async (pool) => (await proposalForLead(pool, leadId))?.status)).toBe("viewed");

    await page.getByRole("button", { name: "Accept proposal" }).click();
    await expect(page.getByText("Type your full name.")).toBeVisible();
    await expect(page.getByText("Tick the box to accept the scope, price and terms.")).toBeVisible();

    await page.getByLabel("Full name").fill("Pat Baker");
    await page.getByLabel("Email").fill("pat@crustandcrumb.test");
    await page.getByLabel(/I accept the scope/).check();
    await page.getByRole("button", { name: "Accept proposal" }).click();
    // The page refreshes into its accepted state, which keeps the confirmation.
    const accepted = page.getByRole("region", { name: "Accepted" });
    await expect(accepted).toContainText("Accepted by Pat Baker");
    await expect(accepted).toContainText("will be in touch");
  });
});

test("the accepted deal is won and counts as revenue", async ({ page }) => {
  const deal = await withPool((pool) => dealForLead(pool, leadId));
  expect(deal?.stage).toBe("won");
  expect(deal?.valueCents).toBe(300_000);
  expect(deal?.wonAt).not.toBeNull();

  await page.goto("/overview");
  const revenue = page.getByRole("region", { name: "Revenue won" });
  await expect(revenue.getByText("$3,000")).toBeVisible();
  await expect(revenue.getByText("1 deal won")).toBeVisible();

  await page.goto("/pipeline");
  await expect(column(page, "Won").getByRole("button", { name: new RegExp(BUSINESS) })).toBeVisible();
});
