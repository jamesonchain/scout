import { expect, test } from "@playwright/test";
import { setPlan } from "../support/seed-pipeline";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// The quote builder: line items from the lead's audit, sized to the
// business, priced at the person's rate, then turned into a proposal.
// The seeded bakery has 212 reviews and a scan with weak speed (20),
// mobile (20) and search (40).
const STATE = `e2e/.auth/quotes-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let scannedLeadId = "";
let noWebsiteLeadId = "";

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "quotes");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    [scannedLeadId, noWebsiteLeadId] = (await seedCompletedSearchWithLeads(pool, workspaceId, user.id)).leadIds;
    await pool.query(
      `update businesses set website = null, domain = null where id = (select business_id from leads where id = $1)`,
      [noWebsiteLeadId],
    );
    await setPlan(pool, workspaceId, "pro_monthly");
  } finally {
    await pool.end();
  }
});

const totals = (page: import("@playwright/test").Page) => page.getByRole("complementary", { name: "Quote total" });

test("saves an hourly rate, currency and minimum on the sender profile", async ({ page }) => {
  await page.goto("/settings/outreach");
  const profile = page.locator("form#sender-profile");
  await profile.getByLabel("Hourly rate").fill("50");
  // No onboarding city in this workspace, so the currency starts in US dollars.
  await expect(profile.getByRole("combobox", { name: "Currency" })).toHaveText(/USD/);
  await profile.getByLabel("Minimum project price").fill("abc");
  await profile.getByRole("button", { name: "Save profile" }).click();
  await expect(profile.getByText("Minimum project price must be an amount like 50 or 1,250.")).toBeVisible();
  // A failed save resets the form, as every settings form does, so type the rate again.
  await profile.getByLabel("Hourly rate").fill("50");
  await profile.getByLabel("Minimum project price").fill("");
  await profile.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Sender profile saved. Templates now sign with it.")).toBeVisible();
  await page.reload();
  await expect(profile.getByLabel("Hourly rate")).toHaveValue("50");
});

test("suggests fixes from the audit, sized to a busy business, priced at the rate", async ({ page }) => {
  await page.goto(`/leads/${scannedLeadId}`);
  await page.getByRole("link", { name: "Price this job" }).click();
  await expect(page).toHaveURL(new RegExp(`/leads/${scannedLeadId}/quote$`));
  await expect(page.getByRole("heading", { name: "Quote for Crust & Crumb Bakery" })).toBeVisible();

  await expect(page.getByText("From the audit: a fix for each weak area (speed 20, mobile 20, search 40).")).toBeVisible();
  await expect(page.getByText(/212 Google reviews: a bigger business, so design and build hours are 25% higher, with a reviews section\./)).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Item 1 name" })).toHaveValue("Speed fixes");
  await expect(page.getByRole("textbox", { name: "Speed fixes hours" })).toHaveValue("7.5");
  await expect(page.getByRole("textbox", { name: "Search fixes hours" })).toHaveValue("4");

  // 7.5 + 7.5 + 4 + 3 hours at $50.
  await expect(totals(page).locator("[data-quote-total]")).toHaveText("$1,100");
  await expect(totals(page).locator("[data-quote-range]")).toHaveText("Range $880 to $1,320");
  await expect(totals(page).getByText("Suggested from your rate and the work needed. You set the final price.")).toBeVisible();
  await expect(page.getByText(/average|market rate|others charge/i)).toHaveCount(0);
});

test("edits hours and prices, adds and removes items, and saves a reusable service", async ({ page }) => {
  await page.goto(`/leads/${scannedLeadId}/quote`);
  await page.getByRole("textbox", { name: "Search fixes hours" }).fill("6");
  await expect(totals(page).locator("[data-quote-total]")).toHaveText("$1,200");
  await page.getByRole("textbox", { name: "Reviews section price" }).fill("300");
  await expect(page.getByText("Your price: $300")).toBeVisible();
  await expect(totals(page).locator("[data-quote-total]")).toHaveText("$1,350");

  await page.getByRole("button", { name: "Remove Mobile fixes" }).click();
  await expect(page.getByRole("textbox", { name: "Mobile fixes hours" })).toHaveCount(0);
  await expect(totals(page).locator("[data-quote-total]")).toHaveText("$975");

  await page.getByRole("button", { name: "Add item" }).click();
  await page.getByRole("textbox", { name: "Item 4 name" }).fill("Logo refresh");
  await page.getByRole("textbox", { name: "Logo refresh hours" }).fill("6");
  await expect(totals(page).locator("[data-quote-total]")).toHaveText("$1,275");
  await page.getByRole("button", { name: "Save as service: Logo refresh" }).click();
  await expect(page.getByText("Saved “Logo refresh” to your services")).toBeVisible();

  // Saved services stay, for any lead.
  await page.goto(`/leads/${noWebsiteLeadId}/quote`);
  await page.getByRole("button", { name: "Add Logo refresh 6 h" }).click();
  await expect(page.getByRole("textbox", { name: "Logo refresh hours" })).toHaveValue("6");
  await page.getByRole("button", { name: "Back to the suggestion" }).click();
  await expect(page.getByRole("textbox", { name: "Logo refresh hours" })).toHaveCount(0);
});

test("suggests a starter site with pages for a bakery with no website", async ({ page }) => {
  await page.goto(`/leads/${noWebsiteLeadId}/quote`);
  await expect(page.getByRole("textbox", { name: "Item 1 name" })).toHaveValue("Starter website");
  for (const name of ["Menu page", "Gallery page", "Contact form", "Map and directions", "Basic SEO setup"]) {
    await expect(page.getByRole("textbox", { name: `${name} hours` })).toBeVisible();
  }
  await expect(page.getByText("Bakeries: added menu and gallery pages.")).toBeVisible();
});

test("turns the quote into a proposal with payment terms", async ({ page }) => {
  await page.goto(`/leads/${scannedLeadId}/quote`);
  await expect(totals(page).locator("[data-quote-total]")).toHaveText("$1,100");
  await totals(page).getByRole("combobox", { name: "Payment terms" }).click();
  await page.getByRole("option", { name: "50% upfront, 50% on launch" }).click();
  await totals(page).getByRole("button", { name: "Turn into a proposal" }).click();

  await expect(page).toHaveURL(/\/proposals\/prop_/);
  await expect(page.getByText("Proposal created from your quote")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("Website redesign for Crust & Crumb Bakery");
  await expect(page.getByRole("textbox", { name: "Terms" })).toHaveValue(/^50% \(\$550\) is due to start, and the rest \(\$550\) on launch\./);
  await expect(page.getByRole("complementary", { name: "Proposal status" })).toContainText("$1,100");

  // A second click updates the same draft instead of starting another.
  await page.goto(`/leads/${scannedLeadId}/quote`);
  await page.getByRole("textbox", { name: "Speed fixes price" }).fill("500");
  await totals(page).getByRole("button", { name: "Turn into a proposal" }).click();
  await expect(page.getByText("Your draft proposal now has this quote")).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Proposal status" })).toContainText("$1,225");
});
