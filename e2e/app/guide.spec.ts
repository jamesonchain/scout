import { expect, test } from "@playwright/test";
import { GUIDE_SECTIONS, TOUR_SECTION_IDS, guideSection } from "../../src/content/guide";

test.describe("in app guide", () => {
  test("the sidebar Help link opens the guide, with search", async ({ page }) => {
    await page.goto("/overview");
    await page.getByRole("link", { name: "Help", exact: true }).click();
    await expect(page).toHaveURL(/\/app\/help$/);
    await expect(page.getByRole("heading", { level: 1, name: "How it works" })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: `${GUIDE_SECTIONS.length} sections.` })).toBeVisible();

    await page.getByRole("searchbox", { name: "Search the guide" }).fill("follow up");
    await expect(page.getByRole("status").filter({ hasText: /mention “follow up”/ })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: guideSection("outreach-log").title, exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: guideSection("white-label").title, exact: true })).toHaveCount(0);

    await page.getByRole("searchbox", { name: "Search the guide" }).fill("zzzz nothing");
    await expect(page.getByText("Nothing in the guide mentions that.")).toBeVisible();
  });

  test("cmd k jumps to the guide", async ({ page }) => {
    await page.goto("/overview");
    const dialog = page.getByRole("dialog", { name: "Command menu" });
    await expect(async () => {
      await page.keyboard.press("ControlOrMeta+k");
      await expect(dialog).toBeVisible({ timeout: 1000 });
    }).toPass();
    await dialog.getByPlaceholder("Type a command or search…").fill("how it works");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/app\/help$/);
  });

  test("the ? beside a page title opens its guide section without leaving the page", async ({ page }) => {
    await page.goto("/pipeline");
    await page.getByRole("button", { name: "Help: Pipeline" }).click();
    const panel = page.getByRole("dialog", { name: "How it works" });
    await expect(panel.getByRole("heading", { name: "Pipeline", exact: true })).toBeVisible();
    await expect(panel.getByRole("link", { name: "Open the full guide" })).toHaveAttribute("href", "/app/help#pipeline");
    await expect(panel.getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "/pricing");
    await expect(panel.getByRole("link", { name: "What's new" })).toHaveAttribute("href", "/changelog");
    await expect(page).toHaveURL(/\/pipeline$/);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  });

  test("settings tabs open the guide for the tab you are on", async ({ page }) => {
    await page.goto("/settings/billing");
    await page.getByRole("button", { name: "Help: Credits and plans" }).click();
    await expect(page.getByRole("dialog", { name: "How it works" }).getByRole("link", { name: "Open the full guide" })).toHaveAttribute(
      "href",
      "/app/help#credits",
    );
  });
});

test.describe("first run tour", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies({ name: "scout_tour" });
  });

  test("shows five stops on the dashboard and stays away once skipped", async ({ page }) => {
    await page.goto("/overview");
    const tour = page.getByRole("dialog");
    await expect(tour.getByRole("heading", { name: guideSection(TOUR_SECTION_IDS[0]!).title })).toBeVisible();
    for (const id of TOUR_SECTION_IDS.slice(1)) {
      await tour.getByRole("button", { name: "Next" }).click();
      await expect(tour.getByRole("heading", { name: guideSection(id).title })).toBeVisible();
    }
    await expect(tour.getByRole("link", { name: "Start your first search" })).toBeVisible();
    await tour.getByRole("button", { name: "Back" }).click();
    await tour.getByRole("button", { name: "Skip tour" }).click();
    await expect(tour).toBeHidden();

    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect((await page.context().cookies()).find((c) => c.name === "scout_tour")?.value).toBe("done");
  });

  test("can be replayed from the guide", async ({ page, context }) => {
    await context.addCookies([{ name: "scout_tour", value: "done", domain: "localhost", path: "/" }]);
    await page.goto("/app/help");
    await page.getByRole("button", { name: "Replay tour" }).click();
    await expect(page.getByRole("dialog").getByRole("heading", { name: guideSection(TOUR_SECTION_IDS[0]!).title })).toBeVisible();
  });
});
