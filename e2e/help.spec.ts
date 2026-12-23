import { expect, test } from "@playwright/test";

test.describe("help center", () => {
  test("lists the cold email rules", async ({ page }) => {
    await page.goto("/help");
    await expect(page.getByRole("heading", { level: 1, name: "Help center" })).toBeVisible();
    await page.getByRole("main").getByRole("link", { name: /Cold email rules/ }).click();
    await expect(page).toHaveURL(/\/help\/cold-email$/);
  });

  test("the cold email article explains opt-outs and is public", async ({ page }) => {
    const response = await page.goto("/help/cold-email");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/Cold email rules/);
    await expect(page.getByRole("heading", { level: 1, name: "Cold email rules" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "The rules that apply almost everywhere" })).toBeVisible();
    await expect(page.getByText("Scout writes your outreach emails, but it never sends them.")).toBeVisible();
  });
});
