import { expect, test } from "@playwright/test";
import { createSignedInState } from "../support/signed-in-state";

// Phone navigation uses fixed tabs and a More sheet instead of the sidebar drawer.
const STATE = `e2e/.auth/mobile-drawer-${process.pid}.json`;
const MOBILE_WIDTH = Number(process.env.MOBILE_WIDTH ?? 390);

test.use({ storageState: STATE, viewport: { width: MOBILE_WIDTH, height: 844 }, hasTouch: true, isMobile: true });

test.beforeAll(async ({ browser }) => {
  await createSignedInState(STATE, "mobile-drawer");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();
});

test("the bottom tabs open the four main sections", async ({ page }) => {
  await page.goto("/overview");
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  for (const [name, path] of [
    ["Leads", "/leads"],
    ["Pipeline", "/pipeline"],
    ["Searches", "/searches"],
    ["Dashboard", "/overview"],
  ] as const) {
    const link = nav.getByRole("link", { name, exact: true });
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(link).toHaveAttribute("aria-current", "page");
  }
});

test("More opens a grouped sheet with app destinations", async ({ page }) => {
  await page.goto("/overview");
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await nav.getByRole("button", { name: "More" }).click();
  const sheet = page.locator("[data-mobile-more-sheet]");
  await expect(sheet).toBeVisible();
  for (const name of ["Settings", "Billing", "Help"]) {
    await expect(sheet.getByRole("link", { name })).toBeVisible();
  }
  await expect(sheet.getByRole("link", { name: "Admin" })).toHaveCount(0);
  await expect(sheet.getByRole("button", { name: "Sign out" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
});

test("swiping down on the More handle closes the sheet", async ({ page }) => {
  await page.goto("/overview");
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await nav.getByRole("button", { name: "More" }).click();
  const sheet = page.locator("[data-mobile-more-sheet]");
  const handle = sheet.locator(":scope > div").first();
  await handle.dispatchEvent("touchstart", { touches: [{ identifier: 1, clientX: 195, clientY: 10 }] });
  await handle.dispatchEvent("touchend", { changedTouches: [{ identifier: 1, clientX: 195, clientY: 100 }] });
  await expect(sheet).toBeHidden();
});

test("the search icon opens a full-screen search dialog", async ({ page }) => {
  await page.goto("/overview");
  await page.getByRole("button", { name: "Search" }).click();
  const dialog = page.getByRole("dialog", { name: "Command menu" });
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  expect(Math.round(box?.x ?? -1)).toBe(0);
  expect(Math.round(box?.y ?? -1)).toBe(0);
  expect(Math.round(box?.width ?? -1)).toBe(MOBILE_WIDTH);
  expect(Math.round(box?.height ?? -1)).toBe(844);
});
