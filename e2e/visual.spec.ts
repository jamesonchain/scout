import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Visual regression snapshots of every home page section, once with motion
 * and once with reduced motion. The page clock is frozen and advanced by
 * hand, so looping scenes always stop on the same frame; CSS animations are
 * settled by Playwright and the globe canvas is masked. Desktop Chrome only.
 * Refresh after a deliberate design change with:
 *   pnpm playwright test e2e/visual.spec.ts --update-snapshots
 */
const SECTIONS = [
  ["hero", "#hero"],
  ["try", "#try"],
  ["demo", "#demo"],
  ["how-it-works", "#how-it-works"],
  ["features", "#features"],
  ["examples", "#examples"],
  ["roast", "#roast"],
  ["pricing", "#pricing"],
  ["faq", "#faq"],
] as const;

/** The sticky header would otherwise be painted over tall sections mid-screenshot. */
const HIDE_HEADER = "[data-site-header] { visibility: hidden !important; }";

async function settle(page: Page, section: Locator) {
  await section.scrollIntoViewIfNeeded();
  // Intersection observers report on real time; let them fire before the frozen clock moves on.
  await page.waitForTimeout(300);
  await page.clock.runFor(2_500);
  await page.waitForTimeout(100);
  await page.clock.runFor(1_000);
  await section.evaluate(async (element) => {
    await document.fonts.ready;
    await Promise.all(
      [...element.querySelectorAll("img")].map((img) => {
        img.loading = "eager";
        return img.complete ? null : new Promise((resolve) => img.addEventListener("load", resolve, { once: true }));
      }),
    );
  });
}

for (const mode of ["motion", "reduced"] as const) {
  test.describe(`home sections, ${mode}`, () => {
    test.use({ reducedMotion: mode === "reduced" ? "reduce" : "no-preference", viewport: { width: 1280, height: 800 } });

    test.beforeEach(async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "chromium", "Snapshots are taken on desktop Chrome only.");
      await page.clock.install({ time: new Date("2026-03-02T10:00:00Z") });
      await page.goto("/");
      // Scenes start their loops when an observer sees them, on real time: let that happen first.
      await page.waitForTimeout(500);
      await page.clock.runFor(3_000);
    });

    for (const [name, selector] of SECTIONS) {
      test(name, async ({ page }) => {
        const section = page.locator(selector).first();
        await settle(page, section);
        await expect(section).toHaveScreenshot(`${name}-${mode}.png`, {
          animations: "disabled",
          caret: "hide",
          mask: [page.locator("canvas")],
          style: HIDE_HEADER,
          maxDiffPixelRatio: 0.01,
        });
      });
    }
  });
}

test("the 404 page", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "Snapshots are taken on desktop Chrome only.");
  await page.clock.install({ time: new Date("2026-03-02T10:00:00Z") });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/this-page-does-not-exist");
  await expect(page.locator("main")).toHaveScreenshot("not-found.png", { animations: "disabled", maxDiffPixelRatio: 0.01 });
});
