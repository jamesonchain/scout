import { test } from "@playwright/test";
import { expectAccessible } from "./support/axe";

const PAGES = [
  "/",
  "/features",
  "/pricing",
  "/examples",
  "/examples/paul-calder-dental-leeds",
  "/for/web-designers",
  "/for/seo-freelancers",
  "/for/agencies",
  "/blog",
  "/blog/how-the-opportunity-score-works",
  "/changelog",
  "/help",
  "/help/credits",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/acceptable-use",
  "/login",
  "/signup",
];

// Reveal animations start transparent; with reduced motion everything is shown at once.
test.use({ reducedMotion: "reduce" });

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });
    for (const path of PAGES) {
      test(`${path} meets WCAG AA`, async ({ page }) => {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        await expectAccessible(page);
      });
    }
  });
}
