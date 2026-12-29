import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { SEEDED_SCORE, seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user and seeded data. Only the seeded lead with a finished scan is
// opened: opening an unscanned lead would start a real, paid scan.
const STATE = `e2e/.auth/leads-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let scannedLeadId = "";

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "leads");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    const seeded = await seedCompletedSearchWithLeads(pool, workspaceId, user.id, { scannableSites: true });
    scannedLeadId = seeded.leadIds[0];
  } finally {
    await pool.end();
  }
});

test.describe("leads table", () => {
  test("lists leads with the highest Opportunity Score first", async ({ page }) => {
    await page.goto("/leads");
    await expect(page.getByRole("heading", { name: "Leads", level: 1 })).toBeVisible();
    // Lead rows only: the day and search headers are rows too.
    const rows = page.getByRole("table").getByRole("row").filter({ has: page.locator('a[href^="/leads/"]') });
    await expect(rows).toHaveCount(3);
    await expect(rows.first()).toContainText("Crust & Crumb Bakery");
    await expect(rows.first()).toContainText(String(SEEDED_SCORE));
    await expect(page.getByText("3 of 3 leads")).toBeVisible();
  });

  test("searches and filters leads", async ({ page }) => {
    await page.goto("/leads");
    await page.getByRole("searchbox", { name: "Search leads" }).fill("hearth");
    await expect(page.getByText("1 of 3 leads")).toBeVisible();
    await expect(page.getByRole("table")).toContainText("Hearth Loaf Co");

    await page.getByRole("button", { name: "Clear filters" }).first().click();
    await page.getByRole("button", { name: "Filter" }).click();
    await page.getByRole("menuitemradio", { name: "Scanned", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByText("1 of 3 leads")).toBeVisible();
    await expect(page.getByRole("table")).toContainText("Crust & Crumb Bakery");
  });

  test("shows and hides columns", async ({ page }) => {
    await page.goto("/leads");
    await expect(page.getByRole("columnheader", { name: "Reviews" })).toHaveCount(0);
    await page.getByRole("button", { name: "Columns" }).click();
    await page.getByRole("menuitemcheckbox", { name: "Reviews" }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("columnheader", { name: "Reviews" })).toBeVisible();
  });

  test("selects leads and shows the scan cost, with no bulk export", async ({ page }) => {
    await page.goto("/leads");
    await page.getByRole("checkbox", { name: "Select Rose City Rolls" }).click();
    const bar = page.getByRole("region", { name: "Selected leads" });
    await expect(bar).toContainText("1 selected");
    await expect(bar.getByRole("button", { name: "Scan 1" })).toBeVisible();
    await expect(bar.getByText(/Uses 1 credit|Free: already unlocked/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Export/ })).toHaveCount(0);
  });

  test("exports only pipeline leads, on paid plans, up to 200 rows a day", async ({ page }) => {
    await page.goto("/pipeline");
    await expect(page.getByRole("button", { name: "Export" })).toBeDisabled();

    await page.goto(`/leads/${scannedLeadId}`);
    const name = (await page.getByRole("heading", { level: 1 }).textContent())!.trim();
    await page.getByRole("button", { name: "Add to pipeline" }).click();
    await expect(page.getByText("Added to the pipeline")).toBeVisible();

    await page.goto("/pipeline");
    await page.getByRole("button", { name: "Export" }).click();
    await expect(page.getByRole("menuitem", { name: /Google Sheets/ })).toBeDisabled();
    await expect(page.getByRole("menuitem", { name: "Exports come with Starter and above" })).toBeVisible();
    await page.keyboard.press("Escape");

    const { pool } = createTestAuth();
    try {
      await pool.query(`update workspaces set plan_id = 'starter' where id = (select workspace_id from leads where id = $1)`, [scannedLeadId]);
      await page.reload();
      await page.getByRole("button", { name: "Export" }).click();
      await expect(page.getByText("1 pipeline lead. 200 of 200 rows left today.")).toBeVisible();
      const download = page.waitForEvent("download");
      await page.getByRole("menuitem", { name: /HubSpot/ }).click();
      const file = await download;
      expect(file.suggestedFilename()).toMatch(/^scout-leads-hubspot-\d{4}-\d{2}-\d{2}\.csv$/);
      const csv = await readFile((await file.path())!, "utf8");
      expect(csv).toContain(name);
      for (const other of ["Rose City Rolls", "Hearth Loaf Co", "Crust & Crumb Bakery"].filter((n) => n !== name)) {
        expect(csv).not.toContain(other);
      }

      await page.reload();
      await page.getByRole("button", { name: "Export" }).click();
      await expect(page.getByText("1 pipeline lead. 199 of 200 rows left today.")).toBeVisible();
      await page.keyboard.press("Escape");

      await pool.query(
        `insert into audit_log (id, workspace_id, action, metadata)
         select 'aud_e2e_cap_' || $2, workspace_id, 'leads.exported', '{"count": 199}'::jsonb from leads where id = $1`,
        [scannedLeadId, String(process.pid)],
      );
      await page.reload();
      await page.getByRole("button", { name: "Export" }).click();
      await expect(page.getByText(/You've used today's 200 rows/)).toBeVisible();
      await expect(page.getByRole("menuitem", { name: /HubSpot/ })).toBeDisabled();
      const refused = await page.request.post("/api/leads/export", { form: { format: "sheets" } });
      expect(refused.status()).toBe(429);
    } finally {
      await pool.end();
    }
  });

  test("saves a view and applies it", async ({ page }) => {
    await page.goto("/leads");
    await page.getByRole("searchbox", { name: "Search leads" }).fill("rolls");
    await page.getByRole("button", { name: "Views" }).click();
    await page.getByRole("menuitem", { name: "Save current view…" }).click();
    await page.getByLabel("Name").fill("Rolls only");
    await page.getByRole("button", { name: "Save view" }).click();
    await expect(page.getByRole("button", { name: "Rolls only" })).toBeVisible();

    // Filters live in the URL, so a reload keeps them.
    await page.reload();
    await expect(page.getByText("1 of 3 leads")).toBeVisible();

    await page.goto("/leads");
    await expect(page.getByText("3 of 3 leads")).toBeVisible();
    await page.getByRole("button", { name: "Views" }).click();
    await page.getByRole("menuitem", { name: "Rolls only" }).click();
    await expect(page.getByText("1 of 3 leads")).toBeVisible();
  });
});

test.describe("lead profile", () => {
  test("shows the score, issues, brand kit and contacts", async ({ page }) => {
    await page.goto(`/leads/${scannedLeadId}`);
    await expect(page.getByRole("heading", { name: "Crust & Crumb Bakery", level: 1 })).toBeVisible();
    // The seeded bars (speed 20, mobile 20, search 40) give a website health of 26.
    await expect(page.getByText("Website health 26 out of 100, needs attention")).toBeAttached();
    await expect(page.getByRole("meter", { name: "Speed quality" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Not built for phones" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Phone number is not tappable" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy color #b45309" })).toBeVisible();
    await expect(page.getByText("Lora")).toBeVisible();
  });

  test("filters issues by category", async ({ page }) => {
    await page.goto(`/leads/${scannedLeadId}`);
    await page.getByRole("group", { name: "Filter issues by category" }).getByRole("button", { name: /Conversion/ }).click();
    await expect(page.getByRole("heading", { name: "Not built for phones" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Phone number is not tappable" })).toBeVisible();
  });

  test("saves notes and adds them to the timeline", async ({ page }) => {
    await page.goto(`/leads/${scannedLeadId}`);
    await page.getByLabel("Notes").fill("Owner is Dana. Call Tuesday.");
    await page.getByRole("button", { name: "Save notes" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Notes")).toHaveValue("Owner is Dana. Call Tuesday.");
    await expect(page.getByText("Notes updated")).toBeVisible();
  });

  test("an unknown lead shows the not found page", async ({ page }) => {
    await page.goto("/leads/lead_doesnotexist");
    await expect(page.getByText(/not found|doesn.t exist/i).first()).toBeVisible();
  });
});
