import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { E2E_ADMIN_EMAIL } from "../support/admin-env";
import { expectAccessible } from "../support/axe";
import { workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";
import { orderData, sendPolarWebhook } from "../support/webhooks";

// The test admin is the only address on the e2e server's admin list. Its
// own workspace buys a plan through a signed webhook, so the report has a
// real order to show.
const STATE = `e2e/.auth/admin-${process.pid}.json`;
const orderId = `e2e_order_${randomUUID()}`;
const costNote = `Launch ads ${randomUUID().slice(0, 8)}`;

test.describe.configure({ mode: "serial" });

test.describe("signed in as someone else", () => {
  test("the admin area is a 404 with no sidebar link", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Nothing to scout here" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Admin" })).toHaveCount(0);
    await page.goto("/overview");
    await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);
  });

  test("the csv export is refused", async ({ request }) => {
    const response = await request.get("/admin/profit.csv");
    expect(response.status()).toBe(404);
  });
});

test.describe("signed in as the admin", () => {
  test.use({ storageState: STATE });

  // Fixtures that read storageState (page, request) cannot be used here: the file does not exist yet.
  test.beforeAll(async ({ browser, playwright, baseURL }) => {
    const user = await createSignedInState(STATE, "admin", E2E_ADMIN_EMAIL);
    const request = await playwright.request.newContext({ baseURL });
    const context = await browser.newContext({ storageState: STATE });
    await (await context.newPage()).goto("/overview");
    await context.close();
    const { pool } = createTestAuth();
    try {
      const workspaceId = await workspaceIdFor(pool, user.id);
      const response = await sendPolarWebhook(request, "order.paid", orderData({ workspaceId, plan: "starter", orderId }));
      expect(response.status()).toBe(202);
    } finally {
      await pool.end();
      await request.dispose();
    }
  });

  test("the sidebar links to the admin area", async ({ page }) => {
    await page.goto("/overview");
    await page.getByRole("link", { name: "Admin" }).click();
    await expect(page.getByRole("heading", { name: "Admin", level: 1 })).toBeVisible();
  });

  test("the profit report lists the order without customer details", async ({ page }) => {
    await page.goto("/admin");
    const orders = page.getByRole("region", { name: "Orders" });
    const row = orders.getByRole("row").filter({ hasText: orderId });
    await expect(row).toContainText("Starter");
    await expect(row).toContainText("$29.00");
    // 4% + 40¢ of $29.00
    await expect(row).toContainText("$1.56");
    await expect(row).toContainText("$27.44");
    await expect(page.getByRole("main")).not.toContainText("buyer@e2e.scout.test");
    await expect(page.getByText("Net profit")).toBeVisible();
  });

  test("a cost entered by hand counts against profit, and can be removed", async ({ page }) => {
    await page.goto("/admin/costs");
    await page.getByLabel("What it was for").fill(costNote);
    await page.getByLabel("Amount (USD)").fill("12.50");
    await page.getByRole("button", { name: "Add cost" }).click();
    await expect(page.getByText("Cost added.")).toBeVisible();
    const list = page.getByRole("region", { name: "Costs entered by hand" });
    await expect(list.getByRole("row").filter({ hasText: costNote })).toContainText("$12.50");

    await page.goto("/admin");
    await expect(page.getByRole("region", { name: "Costs" }).getByRole("row").filter({ hasText: costNote })).toContainText("$12.50");

    await page.goto("/admin/costs");
    await page.getByRole("button", { name: `Remove ${costNote}` }).click();
    await expect(list.getByRole("row").filter({ hasText: costNote })).toHaveCount(0);
    await expect(page.getByText("Cost removed.")).toBeVisible();
  });

  test("rejects a cost with no amount", async ({ page }) => {
    await page.goto("/admin/costs");
    await page.getByLabel("What it was for").fill("Forgot the amount");
    await page.getByRole("button", { name: "Add cost" }).click();
    await expect(page.locator("#cost-amount-error")).toContainText("Enter an amount");
  });

  test("exports the report as csv with orders, costs and net profit", async ({ page }) => {
    await page.goto("/admin");
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "Export CSV" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^scout-profit-2026-12-20-to-\d{4}-\d{2}-\d{2}\.csv$/);
    const csv = await (await import("node:fs/promises")).readFile((await file.path())!, "utf8");
    expect(csv).toContain("order_id,date,currency,gross_amount,refunds,chargebacks,payment_processing_fees,net");
    expect(csv).toContain(`${orderId},`);
    expect(csv).toContain("COSTS");
    expect(csv).toMatch(/\r\nnet_profit,-?\d/);
    expect(csv).not.toContain("@");
  });

  test("shows the conversion funnel", async ({ page }) => {
    await page.goto("/admin/funnel");
    await expect(page.getByRole("heading", { name: "Conversion funnel" })).toBeVisible();
    await expect(page.getByText("Signed up", { exact: true })).toBeVisible();
    await expect(page.getByText("Paid", { exact: true })).toBeVisible();
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test(`every admin screen meets WCAG AA in the ${colorScheme} theme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      for (const path of ["/admin", "/admin/costs", "/admin/funnel"]) {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        await expectAccessible(page);
      }
    });
  }
});
