import { expect, test } from "@playwright/test";

/** The roast runs on recorded fixtures in e2e: the scraped page and PageSpeed run of a real roofing site. */
test.describe("roast my website", () => {
  test("roasts a homepage: health ring, three plain issues, share and the next step", async ({ page }) => {
    await page.goto("/#roast");
    const roast = page.locator("#roast");
    await roast.getByLabel("Website address").fill("a-denverroofing.com");
    await roast.getByRole("button", { name: "Roast it" }).click();

    await expect(roast.getByText(/^Website health \d+ out of 100/)).toBeAttached({ timeout: 30_000 });
    await expect(roast.getByText("a-denverroofing.com", { exact: true })).toBeVisible();
    await expect(roast.getByRole("listitem")).toHaveCount(3);
    await expect(roast.getByRole("link", { name: /Get your \d+ free leads/ })).toHaveAttribute("href", "/signup");
    await expect(roast.getByRole("button", { name: "Share result" })).toBeVisible();
  });

  test("explains what to type when the address isn't a website", async ({ page }) => {
    await page.goto("/#roast");
    const roast = page.locator("#roast");
    await roast.getByLabel("Website address").fill("localhost:3000");
    await roast.getByRole("button", { name: "Roast it" }).click();
    await expect(roast.getByRole("alert")).toContainText("Enter a website address");
  });
});
