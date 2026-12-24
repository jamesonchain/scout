import { expect, test } from "@playwright/test";
import { GUIDE_FAQ, GUIDE_SECTIONS } from "../src/content/guide";

test.describe("how it works", () => {
  test("is public, linked from the header, footer and pricing", async ({ page, isMobile }) => {
    test.skip(isMobile, "The header nav collapses into the menu on phones; the way-home spec covers it.");
    await page.goto("/");
    await expect(page.locator("[data-site-header]").getByRole("link", { name: "How it works" })).toHaveAttribute("href", "/how-it-works");
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "How it works" })).toHaveAttribute("href", "/how-it-works");
    await page.goto("/pricing");
    await expect(page.getByRole("main").getByRole("link", { name: "See how Scout works" })).toHaveAttribute("href", "/how-it-works#credits");
  });

  test("walks through the six steps and every part of Scout", async ({ page }) => {
    const response = await page.goto("/how-it-works");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "From a search to a signed client" })).toBeVisible();
    const steps = page.getByRole("list", { name: "How Scout works, step by step" });
    for (const step of ["Search", "Scan", "Contact", "Pitch", "Track", "Win"]) {
      await expect(steps.getByRole("link", { name: new RegExp(`^${step}`) })).toBeVisible();
    }
    for (const section of GUIDE_SECTIONS) {
      await expect(page.getByRole("heading", { level: 2, name: section.title, exact: true })).toBeAttached();
      await expect(page.getByRole("link", { name: `Try it: ${section.tryIt.label}` }).first()).toHaveAttribute("href", section.tryIt.href);
    }
  });

  test("answers the common questions and links support", async ({ page }) => {
    await page.goto("/how-it-works");
    await expect(page.getByRole("heading", { name: "Common questions" })).toBeVisible();
    for (const item of GUIDE_FAQ) await expect(page.getByText(item.question, { exact: true })).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: "support@tryscout.website" })).toHaveAttribute("href", "mailto:support@tryscout.website");
  });

  test("a step jumps to its section", async ({ page }) => {
    await page.goto("/how-it-works");
    await page.getByRole("list", { name: "How Scout works, step by step" }).getByRole("link", { name: /^Win/ }).click();
    await expect(page).toHaveURL(/#proposals$/);
    await expect(page.getByRole("heading", { level: 2, name: "Proposals", exact: true })).toBeInViewport();
  });
});
