import { expect, test } from "@playwright/test";
import { reportViewCount, seedReport } from "../support/seed-reports";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user and seeded data. The seeded report has no redesign preview, so
// no AI call or image render runs. The owner email goes to a .test address,
// which Scout never sends to.
const STATE = `e2e/.auth/reports-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let leadId = "";
let report = { reportId: "", slug: "" };

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "reports");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    const seeded = await seedCompletedSearchWithLeads(pool, workspaceId, user.id);
    leadId = seeded.leadIds[0];
    report = await seedReport(pool, { workspaceId, leadId, userId: user.id });
  } finally {
    await pool.end();
  }
});

test.describe("public report", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("shows the score, issues and call to action in the prospect's colors", async ({ page }) => {
    await page.goto(`/r/${report.slug}`);
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("How Crust & Crumb Bakery’s website is doing");
    await expect(page.getByRole("heading", { name: "Overall website health" })).toBeVisible();
    // A scan from before Scout read linked pages checked the homepage only, and says so.
    await expect(page.getByText("Pages checked: the homepage", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Not built for phones" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Book a call with Erin" })).toHaveAttribute(
      "href",
      "https://cal.com/erin-tester",
    );
    await expect(page.getByRole("link", { name: /Made with Scout/ })).toBeVisible();
    // The preview failed, so the prospect never sees a redesign section or an error.
    await expect(page.getByRole("heading", { name: "What the homepage could look like" })).toHaveCount(0);
  });

  test("counts a prospect's view once per visit window", async ({ page }) => {
    const { pool } = createTestAuth();
    try {
      const before = await reportViewCount(pool, report.reportId);
      await page.goto(`/r/${report.slug}`);
      await expect.poll(() => reportViewCount(pool, report.reportId)).toBe(before + 1);
      await page.reload();
      await page.waitForLoadState("networkidle");
      expect(await reportViewCount(pool, report.reportId)).toBe(before + 1);
    } finally {
      await pool.end();
    }
  });

  test("downloads as a pdf", async ({ request }) => {
    const response = await request.get(`/r/${report.slug}/pdf`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("application/pdf");
    expect(response.headers()["content-disposition"]).toContain("crust-and-crumb-bakery-website-audit.pdf");
    expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
  });

  test("an unknown report shows the not found page", async ({ page }) => {
    await page.goto("/r/nothing-here-aaaaaaaaaaaa");
    await expect(page.getByRole("heading", { name: "Nothing to scout here" })).toBeVisible();
  });
});

test.describe("report panel", () => {
  test("the owner's own visits are not counted", async ({ page }) => {
    const { pool } = createTestAuth();
    try {
      const before = await reportViewCount(pool, report.reportId);
      await page.goto(`/r/${report.slug}`);
      await page.waitForLoadState("networkidle");
      expect(await reportViewCount(pool, report.reportId)).toBe(before);
    } finally {
      await pool.end();
    }
  });

  test("shows the link, views and a retry for a failed preview", async ({ page }) => {
    await page.goto(`/leads/${leadId}`);
    const panel = page.getByRole("complementary", { name: "Lead details" });
    await expect(panel.getByText(`/r/${report.slug}`)).toBeVisible();
    await expect(panel.getByRole("link", { name: "PDF" })).toHaveAttribute("href", `/r/${report.slug}/pdf`);
    await expect(panel.getByText("The preview couldn't be made.")).toBeVisible();
    await expect(panel.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  // Last: it removes the seeded report. The preview runs inline on the
  // offline e2e server, with the offline AI instead of a model.
  test("creates the report on the lead's first visit, for templates to link", async ({ page }) => {
    const { pool } = createTestAuth();
    try {
      await pool.query(`delete from reports where id = $1`, [report.reportId]);
    } finally {
      await pool.end();
    }
    await page.goto(`/leads/${leadId}`);
    const panel = page.getByRole("complementary", { name: "Lead details" });
    // Creating runs several database round trips and queues the preview job,
    // which can pass 10 seconds while the whole suite runs in parallel.
    await expect(panel.getByText(/\/r\/crust-and-crumb-bakery-/)).toBeVisible({ timeout: 30_000 });
    // The preview is drawn after the response. With AI writing off, its copy comes from a template and is not rewritten.
    await expect(async () => {
      await page.reload();
      await expect(panel.getByText("Ready. It shows on the report next to their current homepage.")).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
    await expect(panel.getByRole("button", { name: "Rewrite the redesign copy" })).toHaveCount(0);
  });
});
