import { expect, test, type Page } from "@playwright/test";

/** Distance from the bottom of the sticky header to the top of an element. */
async function gapBelowHeader(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const header = document.querySelector<HTMLElement>("[data-site-header]")!.getBoundingClientRect().bottom;
    return document.querySelector(sel)!.getBoundingClientRect().top - header;
  }, selector);
}

test.describe("marketing motion", () => {
  test("a nav link scrolls to its section below the header and records the hash", async ({ page, isMobile }) => {
    test.skip(isMobile, "The desktop nav is hidden on phones.");
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    const pricing = nav.getByRole("link", { name: "Pricing" });
    await expect(pricing).toHaveAttribute("href", "#pricing");

    await pricing.click();
    await expect(page).toHaveURL(/#pricing$/);
    await expect.poll(() => gapBelowHeader(page, "#pricing"), { timeout: 5_000 }).toBeGreaterThanOrEqual(0);
    await expect.poll(() => gapBelowHeader(page, "#pricing")).toBeLessThan(40);
    await expect(pricing).toHaveAttribute("aria-current", "location");
  });

  test("back returns to the previous section", async ({ page, isMobile }) => {
    test.skip(isMobile, "The desktop nav is hidden on phones.");
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await nav.getByRole("link", { name: "Pricing" }).click();
    await expect(page).toHaveURL(/#pricing$/);
    await nav.getByRole("link", { name: "Features" }).click();
    await expect(page).toHaveURL(/#features$/);
    await expect(nav.getByRole("link", { name: "Features" })).toHaveAttribute("aria-current", "location");

    await page.goBack();
    await expect(page).toHaveURL(/#pricing$/);
    await expect(nav.getByRole("link", { name: "Pricing" })).toHaveAttribute("aria-current", "location");
  });

  test("the current page carries the indicator on other pages", async ({ page, isMobile }) => {
    test.skip(isMobile, "The desktop nav is hidden on phones.");
    await page.goto("/blog");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Blog" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Features" })).toHaveAttribute("href", "/features");
  });

  test("the mobile menu closes on a tap and scrolls to the section", async ({ page, isMobile }) => {
    test.skip(!isMobile, "The menu button only shows on small screens.");
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("dialog", { name: "Site menu" })).toBeVisible();

    await page.getByRole("link", { name: "Examples" }).click();
    await expect(page).toHaveURL(/#examples$/);
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Site menu" })).toHaveCount(0);
    await expect.poll(() => gapBelowHeader(page, "#examples"), { timeout: 5_000 }).toBeLessThan(40);
  });

  test("sections fade in once they scroll into view", async ({ page }) => {
    await page.goto("/");
    const faq = page.locator("#faq [data-reveal]").first();
    await faq.scrollIntoViewIfNeeded();
    await expect.poll(() => faq.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });

  test("faq answers open", async ({ page }) => {
    await page.goto("/");
    const item = page.locator("#faq details").first();
    await item.locator("summary").click();
    await expect(item).toHaveAttribute("open", "");
    await expect.poll(() => item.locator(".faq-answer").evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(20);
  });
});

test.describe("surprises", () => {
  test("typing scout drops a shower of map pins, but not while typing in a field", async ({ page, isMobile }) => {
    test.skip(isMobile, "Phones have no hardware keyboard.");
    await page.goto("/pricing");
    await page.getByRole("heading", { level: 1 }).click();
    await page.keyboard.type("scout");
    await expect(page.getByTestId("pin-shower")).toBeAttached();
    await expect(page.getByTestId("pin-shower")).not.toBeAttached({ timeout: 8_000 });

    await page.goto("/#roast");
    await page.getByLabel("Website address").fill("scout");
    await expect(page.getByTestId("pin-shower")).not.toBeAttached();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("never drops the pin shower", async ({ page, isMobile }) => {
    test.skip(isMobile, "Phones have no hardware keyboard.");
    await page.goto("/pricing");
    await page.keyboard.type("scout");
    await page.waitForTimeout(300);
    await expect(page.getByTestId("pin-shower")).not.toBeAttached();
  });

  test("shows every section at once", async ({ page }) => {
    await page.goto("/");
    // Far below the fold, yet already fully visible.
    await expect.poll(() => page.locator("#faq [data-reveal]").first().evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });

  test("jumps to a section without animating", async ({ page, isMobile }) => {
    test.skip(isMobile, "The desktop nav is hidden on phones.");
    await page.goto("/");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Pricing" }).click();
    // No smooth scroll: the section is in place on the next check.
    expect(await gapBelowHeader(page, "#pricing")).toBeLessThan(40);
  });
});
