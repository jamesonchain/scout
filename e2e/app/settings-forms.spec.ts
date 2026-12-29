import { expect, test } from "@playwright/test";
import { createSignedInState } from "../support/signed-in-state";

/**
 * A failed save keeps what was typed: every field holds its value, and the
 * error shows under the field that failed. Settings forms hand back what
 * they sent with their errors, and refill from it.
 */
const STATE = `e2e/.auth/settings-forms-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

test.beforeAll(async ({ browser }) => {
  await createSignedInState(STATE, "settings-forms");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();
});

test("an invalid hourly rate keeps every other sender profile field as typed", async ({ page }) => {
  await page.goto("/settings/outreach");
  const profile = page.locator("form#sender-profile");
  const typed: Record<string, string> = {
    "Your name": "Ada Obi",
    "Your role": "web developer",
    "Business or studio name": "Lagoon Web Studio",
    "Your city": "Lagos",
    "What you do": "build fast websites for local shops",
    "Portfolio link": "https://lagoon.example.com",
    "Starting price": "from ₦250,000",
    Signature: "+234 803 555 0101",
    "Minimum project price": "400",
  };
  for (const [label, value] of Object.entries(typed)) await profile.getByLabel(label, { exact: true }).fill(value);
  await profile.getByRole("combobox", { name: "Currency" }).click();
  await page.getByRole("option", { name: /^GBP/ }).click();
  await profile.getByLabel("Hourly rate").fill("fifty");

  await profile.getByRole("button", { name: "Save profile" }).click();

  // The error sits under the hourly rate, and that field is marked invalid.
  const rate = profile.getByLabel("Hourly rate");
  await expect(page.locator("#sender-hourlyRate-error")).toHaveText("Hourly rate must be an amount like 50 or 1,250.");
  await expect(rate).toHaveAttribute("aria-invalid", "true");
  await expect(rate).toHaveValue("fifty");
  for (const [label, value] of Object.entries(typed)) await expect(profile.getByLabel(label, { exact: true })).toHaveValue(value);
  await expect(profile.getByRole("combobox", { name: "Currency" })).toHaveText(/GBP/);
  await expect(page.getByText("Sender profile saved.")).toHaveCount(0);

  // Fixing the one field saves all of them.
  await rate.fill("45");
  await profile.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Sender profile saved. Templates now sign with it.")).toBeVisible();
  await page.reload();
  await expect(profile.getByLabel("Hourly rate")).toHaveValue("45");
  await expect(profile.getByLabel("Your city", { exact: true })).toHaveValue("Lagos");
  await expect(profile.getByRole("combobox", { name: "Currency" })).toHaveText(/GBP/);
});

test("an invalid booking link keeps the report call to action as typed", async ({ page }) => {
  await page.goto("/settings/branding");
  const form = page.locator("form").filter({ has: page.getByLabel("Booking link") });
  await form.getByLabel("Name shown to prospects").fill("Ada at Lagoon");
  await form.getByLabel("Photo link").fill("https://lagoon.example.com/ada.jpg");
  await form.getByLabel("Booking link").fill("not a link");
  await form.getByRole("button", { name: "Save" }).click();

  await expect(page.locator("#bookingUrl-error")).toBeVisible();
  await expect(form.getByLabel("Booking link")).toHaveValue("not a link");
  await expect(form.getByLabel("Name shown to prospects")).toHaveValue("Ada at Lagoon");
  await expect(form.getByLabel("Photo link")).toHaveValue("https://lagoon.example.com/ada.jpg");
});

test("an invalid do not contact entry keeps its reason", async ({ page }) => {
  await page.goto("/settings/outreach");
  await page.getByLabel("Email, domain or phone").fill("??");
  await page.getByLabel("Reason (optional)").fill("Asked us to stop on the phone");
  await page.getByRole("button", { name: "Add", exact: true }).click();

  await expect(page.locator("#dnc-value-error")).toBeVisible();
  await expect(page.getByLabel("Email, domain or phone")).toHaveValue("??");
  await expect(page.getByLabel("Reason (optional)")).toHaveValue("Asked us to stop on the phone");
});
