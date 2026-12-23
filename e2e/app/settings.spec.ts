import { expect, test } from "@playwright/test";
import { createSignedInState } from "../support/signed-in-state";

// These tests change workspace settings, so they get their own user and never
// disturb the shared user the shell specs read from.
// One file per worker process, so parallel workers never share a session.
const STATE = `e2e/.auth/settings-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
// Each save revalidates the whole shell: several remote database round trips.
test.use({ actionTimeout: 20_000 });
const slowExpect = expect.configure({ timeout: 20_000 });
test.use({ storageState: STATE });
test.beforeAll(async () => {
  await createSignedInState(STATE, "settings");
});

test.describe("settings", () => {
  test("renames the workspace", async ({ page }) => {
    await page.goto("/settings");
    await page.getByLabel("Name", { exact: true }).fill("Erin Design Co");
    await page.getByRole("button", { name: "Save" }).click();
    await slowExpect(page.getByText("Workspace renamed.")).toBeVisible();
    await slowExpect(page.getByRole("button", { name: /^Erin Design Co .*Switch workspace$/ })).toBeVisible();
  });

  test("rejects a too short workspace name", async ({ page }) => {
    await page.goto("/settings");
    await page.getByLabel("Name", { exact: true }).fill("E");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("#name-error")).toHaveText("Workspace name must be at least 2 characters.");
  });

  test("saves the profile name", async ({ page }) => {
    await page.goto("/settings/profile");
    await page.getByLabel("Full name").fill("Erin Q Tester");
    await page.getByRole("button", { name: "Save" }).click();
    await slowExpect(page.getByText("Profile saved.")).toBeVisible();
  });

  test("validates the booking link", async ({ page }) => {
    await page.goto("/settings/branding");
    const section = page.getByRole("region", { name: "Report call to action" });
    await section.getByLabel("Booking link").fill("cal.com/erin");
    await section.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("#bookingUrl-error")).toContainText("https://");
    await section.getByLabel("Booking link").fill("https://cal.com/erin");
    await section.getByRole("button", { name: "Save" }).click();
    await slowExpect(page.getByText("Branding saved.")).toBeVisible();
  });

  test("the free trial has one seat, so invites are disabled", async ({ page }) => {
    await page.goto("/settings/team");
    await expect(page.getByText("seat used", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Send invite" })).toBeDisabled();
    await expect(page.getByText("(you)")).toBeVisible();
  });
});
