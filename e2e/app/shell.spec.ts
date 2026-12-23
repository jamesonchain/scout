import { expect, test } from "@playwright/test";

test.describe("app shell", () => {
  test("shows the sidebar, workspace and credits", async ({ page }) => {
    await page.goto("/overview");
    const nav = page.getByRole("navigation", { name: "Main navigation" });
    await expect(nav.getByRole("link", { name: "Dashboard" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Searches" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Erin's workspace .*Switch workspace$/ })).toBeVisible();
    await expect(page.getByRole("meter", { name: "Lead credits" })).toHaveAttribute("aria-valuenow", "5");
  });

  test("overview shows the default widgets and the empty activity state", async ({ page }) => {
    await page.goto("/overview");
    await expect(page.getByRole("heading", { name: "Welcome back, Erin" })).toBeVisible();
    const dashboard = page.getByRole("region", { name: "Dashboard" });
    for (const title of ["Leads found", "Revenue won", "Pipeline value", "Credits left", "Activity, last 30 days"]) {
      await expect(dashboard.getByRole("region", { name: title })).toBeVisible();
    }
    await expect(page.getByText("No activity in the last 30 days")).toBeVisible();
  });

  test("cmd k opens the command menu and navigates", async ({ page }) => {
    await page.goto("/overview");
    const dialog = page.getByRole("dialog", { name: "Command menu" });
    // The shell streams in, so retry until it has hydrated and listens for keys.
    await expect(async () => {
      await page.keyboard.press("ControlOrMeta+k");
      await expect(dialog).toBeVisible({ timeout: 1000 });
    }).toPass();
    await dialog.getByPlaceholder("Type a command or search…").fill("settings");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/settings$/);
  });

  test("g then s goes to searches", async ({ page }) => {
    await page.goto("/overview");
    await page.locator("body").click();
    // The shell streams in, so retry until it has hydrated and listens for keys.
    await expect(async () => {
      await page.keyboard.press("g");
      await page.keyboard.press("s");
      await expect(page).toHaveURL(/\/searches$/, { timeout: 1000 });
    }).toPass();
    await expect(page.getByRole("heading", { name: "Searches", level: 1 })).toBeVisible();
  });

  test("the sidebar collapses and remembers it", async ({ page }) => {
    await page.goto("/overview");
    const sidebar = page.locator("[data-slot=sidebar][data-state]").first();
    await expect(sidebar).toHaveAttribute("data-state", "expanded");
    await page.getByRole("button", { name: "Toggle sidebar" }).first().click();
    await expect(sidebar).toHaveAttribute("data-state", "collapsed");
    await page.reload();
    await expect(sidebar).toHaveAttribute("data-state", "collapsed");
  });

  // Inside the streamed app shell the status is already sent, so assert the page.
  test("unknown searches show the 404 page", async ({ page }) => {
    await page.goto("/searches/srch_doesnotexist");
    await expect(page.getByRole("heading", { name: "Nothing to scout here" })).toBeVisible();
  });
});
