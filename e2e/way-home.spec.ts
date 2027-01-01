import { type Page, expect, test } from "@playwright/test";

/**
 * Every public page has an obvious way home or back. Pages come from the
 * sitemap, so a new page is covered as soon as it is listed there.
 */

const MIN_TAP = 44;

async function sitePaths(page: Page): Promise<string[]> {
  const response = await page.request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);
  const xml = await response.text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  return [...new Set(paths)].filter((path) => path !== "/");
}

/** On phones a control must be at least 44px tall to tap. */
async function expectTappable(page: Page, control: ReturnType<Page["getByRole"]>) {
  if ((page.viewportSize()?.width ?? 1280) >= 768) return;
  const box = await control.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(MIN_TAP);
}

test.describe("way home on public pages", () => {
  test("every page below home has a back control that leaves the page", async ({ page }) => {
    test.setTimeout(240_000);
    const paths = await sitePaths(page);
    expect(paths.length).toBeGreaterThan(10);

    for (const path of paths) {
      await test.step(path, async () => {
        await page.goto(path);
        const home = page.getByRole("banner").getByRole("link", { name: "Scout home" });
        await expect(home, `${path} logo`).toHaveAttribute("href", "/");
        await expectTappable(page, home);

        // The phone redesign uses the persistent logo as the way home; the
        // desktop breadcrumb/back control is intentionally hidden on phones.
        if (page.viewportSize()!.width < 768) return;

        const back = page.getByRole("main").getByRole("link", { name: /^Back to / }).first();
        await expect(back, `${path} back control`).toBeVisible();
        await expectTappable(page, back);
        await back.click();
        await expect(page, `${path} back goes somewhere else`).not.toHaveURL(new RegExp(`${path}$`));
      });
    }
  });

  test("the logo goes home", async ({ page }) => {
    await page.goto("/pricing");
    await page.getByRole("banner").getByRole("link", { name: "Scout home" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("back returns to the previous site page", async ({ page, isMobile }) => {
    test.skip(isMobile, "Phone pages use the persistent logo instead of desktop back breadcrumbs.");
    await page.goto("/blog");
    // A link inside the site, not a fresh load, so the blog is the page before.
    await page.getByRole("contentinfo").getByRole("link", { name: "Pricing" }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    await page.getByRole("main").getByRole("link", { name: "Back to Blog" }).click();
    await expect(page).toHaveURL(/\/blog$/);
  });

  test("the navigation lists Home first", async ({ page, isMobile }) => {
    await page.goto("/features");
    if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
    const first = page.getByRole("navigation", { name: "Main" }).getByRole("link").first();
    await expect(first).toHaveText("Home");
    await expectTappable(page, first);
    await first.click();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe("way home outside the site", () => {
  for (const path of ["/login", "/signup"]) {
    test(`${path} has back to home`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("banner").getByRole("link", { name: "Scout home" })).toHaveAttribute("href", "/");
      const back = page.getByRole("link", { name: "Back to home" });
      await expectTappable(page, back);
      await back.click();
      await expect(page).toHaveURL(/\/$/);
    });
  }

  test("the 404 page goes home, without a dashboard link when signed out", async ({ page }) => {
    const response = await page.goto("/no-such-page-here");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("link", { name: "Go to dashboard" })).toHaveCount(0);
    const home = page.getByRole("link", { name: "Go home" });
    await expectTappable(page, home);
    await home.click();
    await expect(page).toHaveURL(/\/$/);
  });
});
