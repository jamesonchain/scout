import { expect, test } from "@playwright/test";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// These tests change workspace settings, so they get their own user and never
// disturb the shared user the shell specs read from.
// One file per worker process, so parallel workers never share a session.
const STATE = `e2e/.auth/settings-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
// Each save revalidates the whole shell: several remote database round trips.
test.use({ actionTimeout: 20_000 });
const slowExpect = expect.configure({ timeout: 20_000 });
test.use({ storageState: STATE });
let userId = "";
test.beforeAll(async () => {
  userId = (await createSignedInState(STATE, "settings")).id;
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

  test("lists sign in methods and offers to connect GitHub", async ({ page }) => {
    await page.goto("/settings/profile");
    const methods = page.getByRole("region", { name: "Sign in methods" });
    await expect(methods.getByText("Email link")).toBeVisible();
    await expect(methods.getByText("Always on")).toBeVisible();
    const githubRow = methods.getByRole("listitem").filter({ hasText: "GitHub" });
    await expect(githubRow.getByText("Not connected")).toBeVisible();
    await expect(githubRow.getByRole("button", { name: "Connect GitHub" })).toBeEnabled();
    await expect(methods.getByText("Apple")).toHaveCount(0);
  });

  test("disconnects a connected GitHub account", async ({ page }) => {
    const { auth, pool } = createTestAuth();
    try {
      const ctx = await auth.$context;
      await ctx.internalAdapter.createAccount({ userId, providerId: "github", accountId: `gh-${userId}` });

      await page.goto("/settings/profile");
      const methods = page.getByRole("region", { name: "Sign in methods" });
      await expect(methods.getByText(/^Connected /)).toBeVisible();
      await methods.getByRole("button", { name: "Disconnect GitHub" }).click();
      await slowExpect(page.getByText("GitHub disconnected.")).toBeVisible();
      await expect(methods.getByRole("button", { name: "Connect GitHub" })).toBeVisible();
      const { rows } = await pool.query("select 1 from accounts where user_id = $1 and provider_id = 'github'", [userId]);
      expect(rows).toHaveLength(0);
    } finally {
      await pool.end();
    }
  });

  test("explains a failed connect when GitHub sends the user back", async ({ page }) => {
    await page.goto("/settings/profile?error=account_already_linked_to_different_user");
    const methods = page.getByRole("region", { name: "Sign in methods" });
    await expect(methods.getByRole("alert")).toContainText("different Scout account");
    // The error is shown once; the address is cleaned up.
    await expect(page).toHaveURL(/\/settings\/profile$/);
  });
});
