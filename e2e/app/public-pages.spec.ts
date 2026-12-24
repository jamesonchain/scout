import { expect, test } from "@playwright/test";

// Signed in people can read every public page; only sign in and sign up send them to the dashboard.
const PUBLIC_PAGES = ["/", "/features", "/examples", "/pricing", "/how-it-works", "/blog", "/changelog", "/help", "/privacy", "/terms", "/refund-policy", "/acceptable-use"];

for (const path of PUBLIC_PAGES) {
  test(`${path} stays open to a signed in person, with a dashboard link`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(path);
    expect(new URL(page.url()).pathname).toBe(path);
    const header = page.locator("[data-site-header]");
    await expect(header.getByRole("link", { name: "Open dashboard" })).toHaveAttribute("href", "/overview");
    await expect(header.getByRole("link", { name: "Your profile" })).toBeVisible();
    await expect(header.getByRole("link", { name: "Sign in" })).toHaveCount(0);
    await expect(header.getByRole("link", { name: "Start free" })).toHaveCount(0);
  });
}

test("the mobile menu offers the dashboard instead of sign in", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/pricing");
  await page.getByRole("button", { name: /menu/i }).click();
  await expect(page.getByRole("link", { name: "Open dashboard" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveCount(0);
});

for (const path of ["/login", "/signup"]) {
  test(`${path} sends a signed in person to the dashboard`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/overview$/);
  });
}

test("the user menu links back to the public site", async ({ page }) => {
  await page.goto("/overview");
  await page.getByRole("button", { name: "Account menu" }).click();
  const menu = page.getByRole("menu");
  await expect(menu.getByRole("menuitem", { name: "Home" })).toHaveAttribute("href", "/");
  await expect(menu.getByRole("menuitem", { name: "Pricing" })).toHaveAttribute("href", "/pricing");
  await expect(menu.getByRole("menuitem", { name: "How it works" })).toHaveAttribute("href", "/how-it-works");
  await expect(menu.getByRole("menuitem", { name: "What's new" })).toHaveAttribute("href", "/changelog");
});
