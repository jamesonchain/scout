import { expect, test } from "@playwright/test";
import { createNotOnboardedState } from "../support/signed-in-state";

const STATE = `e2e/.auth/mobile-onboarding-${process.pid}.json`;

test.use({ storageState: STATE, viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });

test.beforeAll(async () => {
  await createNotOnboardedState(STATE, "mobile-onboarding");
});

test("fresh users see onboarding without overflow and with 44px controls", async ({ page }) => {
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page.getByText("What do you sell?", { exact: true })).toBeVisible();

  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: "/onboarding" })
    .toBe(360);

  const shortTargets = await page
    .locator('button:visible, a:visible, label:visible, [role="button"]:visible')
    .evaluateAll((elements) =>
      elements.flatMap((element) => {
        const bounds = element.getBoundingClientRect();
        return bounds.height < 44 || bounds.width < 44
          ? [`${element.tagName} ${element.textContent?.trim().slice(0, 40) ?? ""}: ${bounds.width}x${bounds.height}px`]
          : [];
      }),
    );
  expect(shortTargets).toEqual([]);
});
