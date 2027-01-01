import { expect, test } from "@playwright/test";

test.describe("auth", () => {
  test("protected pages redirect to login and keep the destination", async ({ page }) => {
    await page.goto("/overview");
    await expect(page).toHaveURL(/\/login\?next=%2Foverview$/);
    await expect(page.getByRole("heading", { name: "Sign in to Scout" })).toBeVisible();
  });

  test("login offers Google, GitHub and email, but not Apple while its flag is off", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue with GitHub" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue with Apple" })).toHaveCount(0);
    await expect(page.getByLabel("Work email")).toBeVisible();
  });

  test("signup offers the same methods and links back to sign in", async ({ page }) => {
    await page.goto("/signup?next=%2Fpipeline");
    await expect(page.getByRole("heading", { name: "Create your Scout account" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue with GitHub" })).toBeVisible();
    await page.getByRole("link", { name: "Sign in" }).last().click();
    await expect(page).toHaveURL(/\/login\?next=%2Fpipeline$/);
  });

  test("a provider without a verified email explains what to do", async ({ page }) => {
    await page.goto("/signup?error=email_not_found");
    await expect(page.locator("#login-error")).toContainText("verified email");
  });

  test("an invalid email is rejected before sending", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Work email").fill("not-an-email");
    await page.getByRole("button", { name: "Continue with email" }).click();
    await expect(page.locator("#login-error")).toHaveText("Enter a valid email address.");
  });

  test("an expired magic link explains what happened", async ({ page }) => {
    await page.goto("/login?error=EXPIRED_TOKEN");
    await expect(page.locator("#login-error")).toContainText("expired or was already used");
  });

  test("an unknown invite token shows a clear message", async ({ page }) => {
    await page.goto("/invite/does-not-exist");
    await expect(page.getByRole("heading", { name: "Invite not found" })).toBeVisible();
  });

  test("home links to sign in", async ({ page, isMobile }) => {
    await page.goto("/");
    // On phones the header links sit behind the menu button.
    const menu = page.getByRole("button", { name: "Open menu" });
    if (await menu.isVisible()) await menu.click();
    const signIn = isMobile
      ? page.getByRole("dialog", { name: "Site menu" }).getByRole("link", { name: "Sign in" })
      : page.getByRole("banner").getByRole("link", { name: "Sign in" });
    await signIn.click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("start free opens signup", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("main").getByRole("link", { name: "Start free" }).first().click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(page.getByRole("heading", { name: "Create your Scout account" })).toBeVisible();
  });
});
