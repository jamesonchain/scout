import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { magicLinkPath } from "./support/magic-link";
import { E2E_EMAIL_DOMAIN, createTestAuth } from "./support/test-auth";
import { orderData, sendPolarWebhook } from "./support/webhooks";

/**
 * One new user's whole path through Scout, from the magic link to a won
 * client: sign up, onboard, search, scan, share the report, buy credits and
 * move the deal. The offline e2e server answers discovery, scans and AI
 * from recordings and takes checkout straight to the return page, so the
 * whole flow runs without the network. The recorded search finds plumbers
 * in Austin; the recorded scan reads a roofing site.
 */

test.describe.configure({ mode: "serial" });
test.skip(({ isMobile }) => isMobile, "one journey is enough; the mobile project covers layout elsewhere");

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const email = `journey-${randomUUID().slice(0, 8)}@${E2E_EMAIL_DOMAIN}`;

async function query<T>(sql: string, params: unknown[]): Promise<T | undefined> {
  const { pool } = createTestAuth();
  try {
    return (await pool.query(sql, params)).rows[0] as T | undefined;
  } finally {
    await pool.end();
  }
}

test("a new user goes from sign up to a won client", async ({ page, browser, request }) => {
  test.setTimeout(180_000);
  // Each run signs in from its own address, clear of the per-IP sign-in limit.
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.77.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });

  await test.step("signs up with a magic link", async () => {
    await page.goto("/login");
    await page.getByLabel("Work email").fill(email);
    await page.getByRole("button", { name: "Continue with email" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

    // .test inboxes get no email, so open a link made the same way the app makes it.
    await page.goto(await magicLinkPath(email));
    await expect(page).toHaveURL(/\/onboarding/);
  });

  await test.step("onboards and lands on a first search", async () => {
    await page.getByText("Website design", { exact: true }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("textbox", { name: "Niche" }).fill("Plumbers");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("combobox", { name: "City" }).fill("Austin, TX");
    await page.getByRole("button", { name: "Find my first leads" }).click();
    await expect(page).toHaveURL(/\/searches\/[\w-]+/);
    await expect(page.getByRole("heading", { name: "Plumbers in Austin, TX" })).toBeVisible();
  });

  let business = "";
  await test.step("the search finds businesses with websites", async () => {
    const rows = page.getByRole("table").getByRole("row");
    await expect(async () => {
      await page.reload();
      await expect(rows.nth(1)).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 45_000 });
    business = (await rows.nth(1).getByRole("link").first().innerText()).trim();
    expect(business.length).toBeGreaterThan(1);
  });

  await test.step("scans the first lead and scores it", async () => {
    const row = page.getByRole("table").getByRole("row").filter({ hasText: business });
    await row.getByRole("button", { name: "Scan website" }).click();
    await expect(async () => {
      await page.reload();
      await expect(row.getByRole("button", { name: "Scan website" })).toHaveCount(0, { timeout: 2_000 });
      await expect(row).toContainText(/\b\d{1,3}\b/);
    }).toPass({ timeout: 60_000 });
    await row.getByRole("link", { name: business }).click();
    await expect(page.getByRole("heading", { name: business })).toBeVisible();
    // The scan left the brand kit out; opening the lead looks it up.
    await expect(page.getByRole("button", { name: "Copy color #e5202a" })).toBeVisible({ timeout: 30_000 });
  });

  let reportUrl = "";
  await test.step("shares a report the prospect can open", async () => {
    const panel = page.getByRole("complementary", { name: "Lead details" });
    // Scout creates the report on the lead's first visit after the scan, so templates can link it.
    await expect(panel.getByRole("link", { name: "Open", exact: true })).toBeVisible({ timeout: 30_000 });
    reportUrl = (await panel.getByRole("link", { name: "Open", exact: true }).getAttribute("href")) ?? "";
    const path = new URL(reportUrl).pathname;
    expect(path).toMatch(/^\/r\/[\w-]+$/);

    const prospect = await browser.newContext();
    try {
      const view = await prospect.newPage();
      await view.goto(path);
      await expect(view.getByRole("heading", { level: 1 })).toContainText(business);
      // The redesign preview was drawn from the offline AI's copy.
      await expect(view.getByRole("img", { name: /redesign/i }).first()).toBeVisible();
    } finally {
      await prospect.close();
    }
  });

  await test.step("buys Starter and gets the credits once the payment clears", async () => {
    await page.goto("/settings/billing");
    await page.getByRole("button", { name: "Buy Starter" }).click();
    await expect(page).toHaveURL(/checkout_id=e2e_checkout_/);
    await expect(page.getByRole("status").filter({ hasText: "Adding your leads" })).toBeVisible();

    const checkoutId = new URL(page.url()).searchParams.get("checkout_id")!;
    const workspace = await query<{ id: string }>(
      `select w.id from workspaces w join users u on u.id = w.owner_id where u.email = $1`,
      [email],
    );
    const paid = await sendPolarWebhook(request, "order.paid", orderData({ workspaceId: workspace!.id, plan: "starter", checkoutId }));
    expect(paid.ok()).toBe(true);
    const welcome = page.getByRole("dialog", { name: "Welcome to Scout Starter" });
    await expect(welcome).toBeVisible({ timeout: 30_000 });
    await expect(welcome).toContainText("100 lead credits just arrived");
    await welcome.getByRole("button", { name: "Close" }).click();
    await expect(welcome).toBeHidden();
  });

  await test.step("adds the lead to the pipeline and moves it along", async () => {
    await page.goto("/leads");
    await page.getByRole("link", { name: business }).first().click();
    await page.getByRole("button", { name: "Add to pipeline" }).click();
    await expect(page.getByText("Added to the pipeline")).toBeVisible();

    await page.goto("/pipeline");
    const card = page.getByRole("button", { name: new RegExp(escapeRegExp(business)) });
    await card.focus();
    const live = page.getByRole("status").filter({ hasText: business });
    await page.keyboard.press("Space");
    await expect(live).toContainText(business);
    await expect(async () => {
      await page.keyboard.press("ArrowRight");
      await expect(live).toHaveText(`${business} is over Contacted.`, { timeout: 2_000 });
    }).toPass({ timeout: 20_000 });
    await page.keyboard.press("Space");
    await expect(live).toHaveText(`${business} dropped in Contacted.`);
    await expect(page.getByRole("region", { name: /^Contacted\b/ }).getByRole("button", { name: new RegExp(escapeRegExp(business)) })).toBeVisible();
  });
});
