import { expect, test, type Page } from "@playwright/test";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Back from a lead returns to the same spot on Leads: scroll, filters,
// search, folded sections, with the lead just viewed highlighted. Opening
// Leads fresh from the sidebar starts at the top.
const STATE = `e2e/.auth/return-position-${process.pid}.json`;
const TOWNS = 12;

test.describe.configure({ mode: "serial" });

let workspaceId = "";
test.use({ storageState: STATE });

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "return-position");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    workspaceId = await workspaceIdFor(pool, user.id);
    // Twelve searches of three leads each: a long page of sections to scroll through.
    for (let town = 1; town <= TOWNS; town++) {
      const { searchId, leadIds } = await seedCompletedSearchWithLeads(pool, workspaceId, user.id);
      await pool.query(`update searches set location = $2, created_at = now() - make_interval(mins => $3) where id = $1`, [
        searchId,
        `Town ${town}`,
        TOWNS - town,
      ]);
      for (const [index, leadId] of leadIds.entries()) {
        await pool.query(`update businesses set name = $2 where id = (select business_id from leads where id = $1)`, [
          leadId,
          `Bakery ${town}-${index + 1}`,
        ]);
      }
    }
  } finally {
    await pool.end();
  }
});

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

type Watched = Window & { returned?: string[] };

// Records every item Scout highlights on return, on each page load, so a check doesn't race the brief highlight.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const watched = window as Watched;
    watched.returned = [];
    new MutationObserver((changes) => {
      for (const change of changes) {
        const element = change.target as HTMLElement;
        if (element.hasAttribute("data-returned") && element.dataset.returnId) watched.returned!.push(element.dataset.returnId);
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-returned"] });
  });
});

const highlighted = (page: Page) => page.evaluate(() => (window as Watched).returned ?? []);

async function expectLeadPage(page: Page, name: string) {
  if ((page.viewportSize()?.width ?? 1280) < 768) {
    await expect(page.getByRole("heading", { name: "Lead", level: 1 })).toBeVisible();
  } else {
    await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  }
}

/** Scrolls most of the way down, then picks a lead that's on screen and opens it. */
async function openLeadFromLowerDown(page: Page): Promise<{ id: string; name: string; y: number }> {
  // The rows are in (a page kept in the background can hold a hidden copy, so only visible ones count).
  await expect(page.locator("[data-return-id]:visible").first()).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, Math.round((document.documentElement.scrollHeight - window.innerHeight) * 0.7)));
  await page.waitForFunction(() => window.scrollY > 400);
  const lead = await page.evaluate(() => {
    const items = [...document.querySelectorAll<HTMLElement>("[data-return-id]")].filter((el) => el.getClientRects().length > 0);
    const onScreen = items.find((el) => {
      const box = el.getBoundingClientRect();
      // Clear of the sticky headers, so clicking it doesn't scroll the page first.
      return box.top > 280 && box.bottom < window.innerHeight - 60;
    })!;
    return { id: onScreen.dataset.returnId!, name: onScreen.querySelector("a[href^='/leads/']")!.textContent!.trim() };
  });
  // A moment for the scroll listener's frame, as a person would take.
  await page.waitForTimeout(100);
  const y = await scrollY(page);
  // Clicked where it is on screen, as a person would; a locator click may scroll the page first.
  const box = (await page.locator(`[data-return-id="${lead.id}"]:visible`).getByRole("link", { name: lead.name, exact: true }).boundingBox())!;
  await page.mouse.click(box.x + Math.min(box.width / 2, 40), box.y + box.height / 2);
  await expect(page).toHaveURL(new RegExp(`/leads/${lead.id}$`));
  await expectLeadPage(page, lead.name);
  // Saved where the list was, with the lead that was opened.
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem("scout:return:leads") ?? "null"));
  expect(saved).toMatchObject({ path: "/leads", itemId: lead.id });
  expect(Math.abs(saved.y - y)).toBeLessThanOrEqual(4);
  return { ...lead, y };
}

async function expectBackAt(page: Page, lead: { id: string; y: number }) {
  // Next.js may finish a Back with a full page load after first showing the list; either way it ends here.
  await expect(async () => {
    expect(await highlighted(page)).toContain(lead.id);
    expect(Math.abs((await scrollY(page)) - lead.y)).toBeLessThanOrEqual(4);
  }).toPass({ timeout: 10_000 });
  // The highlight fades and goes.
  await expect(page.locator("[data-returned]")).toHaveCount(0, { timeout: 5_000 });
}

for (const viewport of [
  { name: "desktop", width: 1280, height: 800 },
  { name: "phone", width: 390, height: 844 },
]) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("Back to Leads returns to the same spot with folded sections kept", async ({ page }) => {
      await page.goto("/leads");
      await expect(page.getByText(`${TOWNS * 3} of ${TOWNS * 3} leads`).locator("visible=true")).toBeVisible();
      // Fold the newest search's section.
      const toggle = page.getByRole("button", { name: `Bakeries in Town ${TOWNS}`, exact: true }).locator("visible=true");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");

      const lead = await openLeadFromLowerDown(page);
      await page.getByRole("link", { name: "Back to Leads" }).click();
      await expect(page).toHaveURL(/\/leads$/);
      await expectBackAt(page, lead);
      await expect(page.getByRole("button", { name: `Bakeries in Town ${TOWNS}`, exact: true }).locator("visible=true")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    });

    test("browser back keeps the search text and scroll", async ({ page }) => {
      await page.goto("/leads");
      await page.getByRole("searchbox", { name: "Search leads" }).fill("Bakery");
      await expect(page).toHaveURL(/\/leads\?.*q=Bakery/);
      const url = page.url();

      const lead = await openLeadFromLowerDown(page);
      await page.goBack();
      await expect(page).toHaveURL(url);
      await expect(page.getByRole("searchbox", { name: "Search leads" })).toHaveValue("Bakery");
      await expectBackAt(page, lead);
    });
  });
}

test("a sorted, flat list comes back to the same spot too", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/leads");
  await page.getByRole("columnheader", { name: /Business/ }).getByRole("button").click();
  await expect(page).toHaveURL(/sort=/);
  const url = page.url();
  const lead = await openLeadFromLowerDown(page);
  await page.goBack();
  await expect(page).toHaveURL(url);
  await expectBackAt(page, lead);
  await expect(page.getByRole("columnheader", { name: /Business/ })).toHaveAttribute("aria-sort", /ascending|descending/);
});

test("Back still returns to the spot when the lead page was reloaded", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/leads");
  await page.getByRole("searchbox", { name: "Search leads" }).fill("Bakery");
  await expect(page).toHaveURL(/q=Bakery/);
  const lead = await openLeadFromLowerDown(page);
  // A full page load in between: Back then loads Leads afresh as well.
  await page.reload();
  await expectLeadPage(page, lead.name);
  // Once the page is interactive (its Back link points at the filtered list), as a person would wait.
  await expect(page.getByRole("link", { name: "Back to Leads" })).toHaveAttribute("href", /q=Bakery/);
  await page.goBack();
  await expect(page).toHaveURL(/\/leads\?.*q=Bakery/);
  await expectBackAt(page, lead);
});

test("opening Leads from the sidebar starts at the top", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/leads");
  await openLeadFromLowerDown(page);
  await page.getByRole("navigation").getByRole("link", { name: "Leads", exact: true }).first().click();
  await expect(page).toHaveURL(/\/leads(\?|$)/);
  await expect(page.getByText(/of \d+ leads/).locator("visible=true")).toBeVisible();
  expect(await scrollY(page)).toBe(0);
  expect(await highlighted(page)).toEqual([]);
});

test("the pipeline comes back to the same board scroll with the deal highlighted", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  // Put a few leads on the board, the last in Lost so the board scrolls sideways to reach it.
  const { pool } = createTestAuth();
  let dealLeadId = "";
  try {
    const { rows } = await pool.query(
      `select l.id from leads l join businesses b on b.id = l.business_id where l.workspace_id = $1 and b.name = 'Bakery 1-1' limit 1`,
      [workspaceId],
    );
    dealLeadId = rows[0].id;
  } finally {
    await pool.end();
  }
  await page.goto(`/leads/${dealLeadId}`);
  await expect(page.getByRole("heading", { name: "Bakery 1-1", level: 1 })).toBeVisible();
  const add = page.getByRole("button", { name: "Add to pipeline" });
  // Already on the board when this test runs again in the same workspace.
  if (await add.isVisible()) {
    await add.click();
    await expect(page.getByText("Added to the pipeline")).toBeVisible();
  }

  await page.goto("/pipeline");
  await expect(page.getByRole("button", { name: /Bakery 1-1/ })).toBeVisible();
  const board = page.locator('[data-return-scroll="board"]');
  await expect(async () => {
    await board.evaluate((el) => el.scrollTo({ left: 300, behavior: "instant" }));
    expect(await board.evaluate((el) => Math.round(el.scrollLeft))).toBeGreaterThan(100);
  }).toPass({ timeout: 5_000 });

  await page.getByRole("button", { name: /Bakery 1-1/ }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("link", { name: "Open lead" })).toBeVisible();
  // Where the board is now: clicking the card may have scrolled it into view.
  const left = await board.evaluate((el) => Math.round(el.scrollLeft));
  await sheet.getByRole("link", { name: "Open lead" }).click();
  await expect(page).toHaveURL(new RegExp(`/leads/${dealLeadId}$`));
  await page.goBack();
  await expect(page).toHaveURL(/\/pipeline$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect.poll(() => board.evaluate((el) => Math.round(el.scrollLeft))).toBe(left);
  const dealId = await page.locator("li[data-return-id]:visible").filter({ hasText: "Bakery 1-1" }).getAttribute("data-return-id");
  await expect.poll(() => highlighted(page)).toContain(dealId);
});

test("the searches list comes back to the search just viewed", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto("/searches");
  const last = page.getByRole("link", { name: /Bakeries in Town 1\b/ });
  await last.scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  const y = await scrollY(page);
  expect(y).toBeGreaterThan(100);
  await last.click();
  await expect(page).toHaveURL(/\/searches\/srch/);
  await page.goBack();
  await expect(page).toHaveURL(/\/searches$/);
  const searchId = await page.locator("li[data-return-id]").filter({ has: page.getByRole("link", { name: /Bakeries in Town 1\b/ }) }).getAttribute("data-return-id");
  await expect.poll(() => highlighted(page)).toContain(searchId);
  expect(Math.abs((await scrollY(page)) - y)).toBeLessThanOrEqual(4);
});
