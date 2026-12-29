import { expect, test, type Page } from "@playwright/test";
import { createSignedInState } from "../support/signed-in-state";

// The sidebar is a drawer on phones. It closes on every page change, a tap
// on the page already open, the overlay, Escape and a swipe left, locks the
// page's scroll while open, and hands focus back to the menu button.
const STATE = `e2e/.auth/mobile-drawer-${process.pid}.json`;

test.use({ storageState: STATE, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test.beforeAll(async ({ browser }) => {
  await createSignedInState(STATE, "mobile-drawer");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();
});

const menuButton = (page: Page) => page.getByRole("button", { name: "Toggle sidebar" });
const drawer = (page: Page) => page.getByRole("dialog", { name: "Sidebar" });

async function openDrawer(page: Page) {
  await menuButton(page).click();
  await expect(drawer(page)).toBeVisible();
  // The page behind can't scroll while the drawer is open.
  await expect(page.locator("body")).toHaveAttribute("data-scroll-locked", /.*/);
}

async function expectClosed(page: Page) {
  await expect(drawer(page)).toHaveCount(0);
  await expect(page.locator("body")).not.toHaveAttribute("data-scroll-locked", /.*/);
}

test("tapping a page in the drawer opens it and closes the drawer", async ({ page }) => {
  await page.goto("/overview");
  for (const [name, path] of [
    ["Leads", "/leads"],
    ["Pipeline", "/pipeline"],
    ["Searches", "/searches"],
    ["Dashboard", "/overview"],
  ] as const) {
    await openDrawer(page);
    await drawer(page).getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expectClosed(page);
    await expect(menuButton(page)).toBeFocused();
  }
});

test("tapping the page already open closes the drawer", async ({ page }) => {
  await page.goto("/leads");
  await openDrawer(page);
  await drawer(page).getByRole("link", { name: "Leads", exact: true }).click();
  await expectClosed(page);
  await expect(page).toHaveURL(/\/leads$/);
});

test("Settings and Help in the drawer close it too", async ({ page }) => {
  await page.goto("/overview");
  await openDrawer(page);
  await drawer(page).getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page).toHaveURL(/\/settings/);
  await expectClosed(page);
  await openDrawer(page);
  await drawer(page).getByRole("link", { name: "Help", exact: true }).click();
  await expect(page).toHaveURL(/\/help/);
  await expectClosed(page);
});

test("the overlay closes the drawer", async ({ page }) => {
  await page.goto("/overview");
  await openDrawer(page);
  // The overlay covers the page to the right of the drawer.
  await page.mouse.click(370, 400);
  await expectClosed(page);
  await expect(menuButton(page)).toBeFocused();
});

test("Escape closes the drawer", async ({ page }) => {
  await page.goto("/overview");
  await openDrawer(page);
  await page.keyboard.press("Escape");
  await expectClosed(page);
  await expect(menuButton(page)).toBeFocused();
});

test("a swipe left closes the drawer, a swipe down doesn't", async ({ page }) => {
  await page.goto("/overview");
  await openDrawer(page);
  const swipe = async (from: [number, number], to: [number, number]) => {
    await drawer(page).dispatchEvent("touchstart", { touches: [{ identifier: 1, clientX: from[0], clientY: from[1] }] });
    await drawer(page).dispatchEvent("touchend", { changedTouches: [{ identifier: 1, clientX: to[0], clientY: to[1] }] });
  };
  await swipe([200, 400], [205, 600]);
  await expect(drawer(page)).toBeVisible();
  await swipe([220, 400], [80, 410]);
  await expectClosed(page);
});
