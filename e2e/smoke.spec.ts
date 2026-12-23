import { expect, test } from "@playwright/test";

test.describe("smoke", () => {
  test("home page renders the headline and how it works", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Scout/);
    await expect(page.getByRole("heading", { level: 1, name: /Find businesses anywhere in the world that need a website/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "From a city to a client in three steps" })).toBeVisible();
  });

  test("theme can be switched to dark", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Change theme" }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("unknown routes show the branded 404", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Nothing to scout here" })).toBeVisible();
  });
});
