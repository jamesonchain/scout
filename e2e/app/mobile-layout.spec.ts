import { expect, test, type Page } from "@playwright/test";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

/**
 * The app on a 390px phone: a page-title header with full-screen search,
 * bottom tabs and a More sheet; calm lead cards
 * with big contact buttons; roomier dashboard cards; and the lead page's
 * actions pinned to the bottom. Visual snapshots in light and dark. Refresh
 * after a deliberate design change with:
 *   pnpm playwright test e2e/app/mobile-layout.spec.ts --update-snapshots
 */
const STATE = `e2e/.auth/mobile-layout-${process.pid}.json`;
const MOBILE_WIDTH = Number(process.env.MOBILE_WIDTH ?? 390);

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE, viewport: { width: MOBILE_WIDTH, height: 844 }, hasTouch: true, isMobile: true, timezoneId: "Africa/Lagos" });

let leadIds: string[] = [];
let searchId = "";

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "mobile-layout");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    ({ leadIds, searchId } = await seedCompletedSearchWithLeads(pool, workspaceId, user.id));
    // The scanned bakery can be called, messaged on WhatsApp and emailed; the last one has no website, only a phone.
    await pool.query(
      `update businesses set phone = '0161 496 0123', email = 'hello@crustandcrumb.co.uk', country_code = 'GB'
       where id = (select business_id from leads where id = $1)`,
      [leadIds[0]],
    );
    // Its site links to WhatsApp on the same number, so WhatsApp is confirmed: a landline alone would be Call only.
    await pool.query(
      `insert into business_contacts (id, business_id, kind, value, source, source_url, confidence)
       values ('ctc_e2e' || substr(md5(random()::text), 1, 16), (select business_id from leads where id = $1), 'whatsapp', '441614960123', 'website', 'https://crustandcrumb.example/contact', 'high')`,
      [leadIds[0]],
    );
    await pool.query(
      `update businesses set website = null, domain = null, phone = '0161 496 0456', country_code = 'GB'
       where id = (select business_id from leads where id = $1)`,
      [leadIds[2]],
    );
  } finally {
    await pool.end();
  }
});

async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}

const options = (page: Page) => ({
  animations: "disabled" as const,
  caret: "hide" as const,
  mask: [
    page.locator("time"),
    page.locator("[data-search-time]"),
    page.getByText(/e2e-scout\.example/),
    page.locator("[data-widget=activity_chart] .recharts-wrapper"),
    page.locator("[data-widget=recent_activity] li"),
    page.locator("img"),
  ],
  maxDiffPixelRatio: 0.01,
});

const card = (page: Page, name: string) => page.locator("[data-lead-card]").filter({ has: page.getByRole("link", { name, exact: true }) });

const appRoutePaths = (leadId: string, searchId: string) => [
  "/overview",
  "/searches",
  "/searches/new",
  `/searches/${searchId}`,
  "/leads",
  `/leads/${leadId}`,
  `/leads/${leadId}/quote`,
  `/leads/${leadId}/mockup`,
  "/pipeline",
  "/settings",
  "/settings/profile",
  "/settings/team",
  "/settings/branding",
  "/settings/outreach",
  "/settings/templates",
  "/settings/notifications",
  "/settings/billing",
  "/app/help",
  "/app/billing",
  "/admin",
  "/admin/costs",
  "/admin/funnel",
];

test("the phone header and More sheet keep navigation within thumb reach", async ({ page }) => {
  await page.goto("/overview");
  const header = page.locator("[data-app-topbar]");
  await expect(header.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(header.getByRole("button", { name: "Toggle sidebar" })).toBeHidden();
  await expect(header.getByRole("button", { name: "Search" })).toBeVisible();
  await expect(header.getByTestId("notification-bell")).toBeHidden();
  await expect(header.getByRole("button", { name: "Account menu" })).toBeHidden();
  await expect(header.getByRole("meter")).toBeHidden();
  await expect(header.getByRole("button", { name: /theme/i })).toBeHidden();
  await expect(header.locator(".season-lights")).toBeHidden();

  for (const button of await header.locator("[data-slot=button]:visible").all()) {
    const box = await button.boundingBox();
    expect(box?.height, (await button.getAttribute("aria-label")) ?? "header button").toBeGreaterThanOrEqual(43.5);
    expect(box?.width).toBeGreaterThanOrEqual(43.5);
  }

  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  for (const title of ["Dashboard", "Leads", "Pipeline", "Searches"]) {
    await expect(nav.getByRole("link", { name: title })).toBeVisible();
  }
  await nav.getByRole("button", { name: "More" }).click();
  const sheet = page.locator("[data-mobile-more-sheet]");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("meter", { name: "Lead credits" })).toBeVisible();
  await expect(sheet.getByRole("link", { name: "Settings" })).toBeVisible();
  await expect(sheet.getByRole("link", { name: "Billing and plans" })).toBeVisible();
  await expect(sheet.getByRole("link", { name: "Help" })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Notifications" })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Change theme" })).toBeVisible();
  await sheet.getByRole("button", { name: "Change theme" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await sheet.getByRole("button", { name: "Change theme" }).click();
  await page.getByRole("menuitemradio", { name: "Light" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
});

test("lead cards: name and one status, scores, details, and big contact buttons", async ({ page }) => {
  await page.goto("/leads");
  const crust = card(page, "Crust & Crumb Bakery");
  await expect(crust).toBeVisible();
  await expect(crust).toContainText("Health");
  await expect(crust).toContainText("Bakery");
  await expect(crust).not.toContainText("e2e-scout.example");
  await expect(crust.getByRole("link", { name: "Call Crust & Crumb Bakery" })).toHaveAttribute("href", "tel:+441614960123");
  await expect(crust.getByRole("link", { name: "WhatsApp Crust & Crumb Bakery" })).toHaveAttribute("href", "https://wa.me/441614960123");
  await expect(crust.getByRole("link", { name: "Email Crust & Crumb Bakery" })).toHaveAttribute("href", "mailto:hello@crustandcrumb.co.uk");
  for (const button of await crust.locator("[data-slot=button]").all()) {
    expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(43.5);
  }
  // A business with no website says so, and isn't unlocked, so only its listed phone is offered.
  const hearth = card(page, "Hearth Loaf Co");
  await expect(hearth).toContainText("No website");
  await expect(hearth.getByRole("link", { name: /^Call/ })).toBeVisible();
  await expect(hearth.getByRole("link", { name: /^(WhatsApp|Email)/ })).toHaveCount(0);

  const padding = await crust.evaluate((el) => getComputedStyle(el).paddingLeft);
  expect(padding).toBe("16px");
  const gap = await crust.evaluate((el) => getComputedStyle(el.parentElement!).rowGap);
  expect(gap).toBe("12px");
  // Body text is 16px; secondary text is 14px and tiny labels are 12px on phones.
  expect(await page.locator("[data-app-content] .text-sm").first().evaluate((el) => getComputedStyle(el).fontSize)).toBe("14px");
  expect(await page.locator("[data-app-content] .text-xs").first().evaluate((el) => getComputedStyle(el).fontSize)).toBe("12px");
});

test("lead filters open in a phone bottom sheet", async ({ page }) => {
  await page.goto("/leads");
  await page.getByRole("button", { name: "Filter leads" }).click();
  const sheet = page.locator("[data-leads-filter-sheet]");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("heading", { name: "Filters" })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Clear" })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Website" })).toBeVisible();
  await expect(sheet.getByRole("group", { name: "Sort leads" })).toBeVisible();
  await expect(sheet.getByText(/Show \d+ leads/)).toBeVisible();
  await sheet.getByRole("button", { name: "Website" }).click();
  await expect(sheet.getByRole("button", { name: "No website" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
});

test("the lead page keeps WhatsApp, Call and Add to pipeline one tap away", async ({ page }) => {
  await page.goto(`/leads/${leadIds[0]}`);
  const bar = page.getByRole("region", { name: "Actions for Crust & Crumb Bakery" });
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("button", { name: "Send outreach" })).toBeVisible();
  await bar.getByRole("button", { name: "More lead actions" }).click();
  const actions = page.getByRole("menu");
  await expect(actions.getByRole("menuitem", { name: "WhatsApp" })).toHaveAttribute("href", "https://wa.me/441614960123");
  await expect(actions.getByRole("menuitem", { name: "Call" })).toHaveAttribute("href", "tel:+441614960123");
  await page.keyboard.press("Escape");
  await expect(actions).toBeHidden();
  await page.mouse.wheel(0, 3000);
  await expect(bar).toBeInViewport();
  const box = await bar.boundingBox();
  const navBox = await page.locator("[data-mobile-bottom-nav]").boundingBox();
  expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(Math.round(navBox?.y ?? 0));

  await bar.getByRole("button", { name: "More lead actions" }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Add to pipeline" }).click();
  await expect(page.getByText("Added to the pipeline")).toBeVisible();
  await expect(bar.getByRole("button", { name: "More lead actions" })).toBeVisible();
  await bar.getByRole("button", { name: "Send outreach" }).click();
  await expect(page.locator("[data-mobile-detail-tabs]")).toHaveAttribute("data-active-tab", "contact");
  await expect(page.getByRole("heading", { name: "Outreach", exact: true })).toBeVisible();
});

test("the pipeline uses stage chips instead of a sideways board", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(page.getByRole("group", { name: "Pipeline stages" })).toBeVisible();
  await expect(page.locator('[data-return-scroll="board"]:visible')).toHaveCount(0);
  await expect(page.locator('[data-mobile-stage-picker] section[aria-labelledby^="stage-"]').first()).toBeVisible();
  await page.setViewportSize({ width: 720, height: 900 });
  await expect(page.getByRole("group", { name: "Pipeline stages" })).toBeVisible();
  await expect(page.locator('[data-return-scroll="board"]:visible')).toHaveCount(0);
});

test("core app routes fit the 360px viewport without horizontal scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const path of appRoutePaths(leadIds[0]!, searchId)) {
    await page.goto(path);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth).catch(() => -1), { message: path })
      .toBe(360);
  }
});

test("a workspace with searches does not show the first-search tour", async ({ page, context }) => {
  await context.clearCookies({ name: "scout_tour" });
  await page.goto("/overview");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Start your first search")).toHaveCount(0);
});

test("the phone logo returns to the marketing homepage", async ({ page }) => {
  await page.goto("/overview");
  await page.getByRole("link", { name: "Scout home" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("search result cards fit 360px without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(`/searches/${searchId}`);
  await expect(page.locator("[data-search-result-card]").first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await expect(page.locator("[data-search-result-card]").first().locator('[data-slot="button"]')).toHaveCount(1);
});

test("Christmas stays hidden after December 26", async ({ page }) => {
  await page.addInitScript(() => {
    const RealDate = Date;
    const fixed = new RealDate("2026-12-27T12:00:00.000Z").getTime();
    class MockDate extends RealDate {
      constructor(value?: string | number | Date) { super(value === undefined ? fixed : value instanceof RealDate ? value.getTime() : value); }
      static now() { return fixed; }
    }
    Object.defineProperty(window, "Date", { value: MockDate });
  });
  await page.goto("/overview");
  await expect(page.getByRole("region", { name: "Season's greetings" })).toBeHidden();
});

test("mobile lead selection replaces the tabs and adds selected leads to the pipeline", async ({ page }) => {
  await page.goto("/leads");
  await page.getByRole("button", { name: "Select", exact: true }).click();
  const actionBar = page.getByRole("region", { name: "Selected leads" });
  await expect(actionBar).toBeVisible();
  await expect(page.locator("[data-mobile-bottom-nav]")).toBeHidden();
  await expect(actionBar.getByRole("button", { name: "Add to pipeline" })).toBeDisabled();

  for (const name of ["Crust & Crumb Bakery", "Hearth Loaf Co"]) {
    await page.getByRole("checkbox", { name: `Select ${name}` }).check();
  }
  await expect(actionBar).toContainText("2 selected");
  const add = actionBar.getByRole("button", { name: "Add to pipeline" });
  await expect(add).toBeEnabled();
  await expect(add).toBeInViewport();
  await add.click();
  await expect(page.getByText(/2 leads added to pipeline/)).toBeVisible();
  await expect(page.locator("[data-mobile-bottom-nav]")).toBeVisible();
  await page.goto("/pipeline");
  await expect(page.getByText("Crust & Crumb Bakery", { exact: true })).toBeVisible();
  await expect(page.getByText("Hearth Loaf Co", { exact: true })).toBeVisible();
});

test("main app navigation and actions have 44px touch targets", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const path of appRoutePaths(leadIds[0]!, searchId)) {
    await page.goto(path);
    const shortTargets = await page
      .locator('button:visible, [role="button"]:visible, [role="tab"]:visible, [role="menuitem"]:visible, nav a:visible, [data-slot="button"]:visible')
      .evaluateAll((elements) =>
        elements.flatMap((element) => {
          const bounds = element.getBoundingClientRect();
          const compactFilter = element.getAttribute("aria-label") === "Filter leads" && bounds.height >= 40;
          return bounds.height < 44 && !compactFilter ? [`${element.tagName} ${element.textContent?.trim().slice(0, 40) ?? ""}: ${bounds.height}px`] : [];
        }),
      );
    expect(shortTargets, path).toEqual([]);
  }
});

for (const scheme of ["light", "dark"] as const) {
  test.describe(scheme, () => {
    test.use({ colorScheme: scheme });

    test("leads", async ({ page }) => {
      await page.goto("/leads");
      await expect(card(page, "Crust & Crumb Bakery")).toBeVisible();
      await settle(page);
      await expect(page).toHaveScreenshot(`phone-leads-${scheme}.png`, options(page));
    });

    test("lead page", async ({ page }) => {
      // The scanned bakery, already in the pipeline from the test above.
      await page.goto(`/leads/${leadIds[0]}`);
      await expect(page.getByRole("region", { name: /^Actions for/ })).toBeVisible();
      await settle(page);
      await expect(page).toHaveScreenshot(`phone-lead-${scheme}.png`, options(page));
    });

    test("dashboard", async ({ page }) => {
      await page.goto("/overview");
      await expect(page.getByRole("region", { name: "Leads found" })).toBeVisible();
      await settle(page);
      await expect(page).toHaveScreenshot(`phone-dashboard-${scheme}.png`, options(page));
    });

    test("More sheet", async ({ page }) => {
      await page.goto("/overview");
      await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "More" }).click();
      const sheet = page.locator("[data-mobile-more-sheet]");
      await expect(sheet.getByRole("meter", { name: "Lead credits" })).toBeVisible();
      await settle(page);
      await expect(page).toHaveScreenshot(`phone-more-sheet-${scheme}.png`, options(page));
    });
  });
}
