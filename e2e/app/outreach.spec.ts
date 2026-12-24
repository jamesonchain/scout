import { expect, test } from "@playwright/test";
import { draftBodies, SEEDED_RECIPIENT, SEEDED_SUBJECTS, seedOutreach } from "../support/seed-outreach";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// Own user and seeded drafts. The "Write emails" button is never clicked,
// so no AI call runs.
const STATE = `e2e/.auth/outreach-${process.pid}.json`;

// AI writing is off until it is turned back on (AI_ENABLED); templates cover outreach meanwhile.
test.skip(process.env.E2E_AI_ENABLED !== "true", "AI writing is off; set E2E_AI_ENABLED=true to run");
test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let leadId = "";
let workspaceId = "";
let userId = "";

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "outreach");
  userId = user.id;
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    workspaceId = await workspaceIdFor(pool, user.id);
    const seeded = await seedCompletedSearchWithLeads(pool, workspaceId, user.id);
    leadId = seeded.leadIds[0];
  } finally {
    await pool.end();
  }
});

const outreach = (page: import("@playwright/test").Page) =>
  page.locator("section", { has: page.getByRole("heading", { name: "Outreach", exact: true }) });

test("a scanned lead offers to write emails", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  const section = outreach(page);
  await expect(section.getByText("Write the first email")).toBeVisible();
  await expect(section.getByRole("button", { name: "Write emails" })).toBeEnabled();
});

test("switches between tones with the mouse and the keyboard", async ({ page }) => {
  const { pool } = createTestAuth();
  try {
    await seedOutreach(pool, { workspaceId, leadId, userId });
  } finally {
    await pool.end();
  }
  await page.goto(`/leads/${leadId}`);
  const section = outreach(page);
  await expect(section.getByRole("tab", { name: "Friendly" })).toHaveAttribute("aria-selected", "true");
  await expect(section.getByText("Friendly draft about the bakery site.")).toBeVisible();

  await section.getByRole("tab", { name: "Direct" }).click();
  await expect(section.getByText("Direct draft: the site is slow on phones.")).toBeVisible();

  await page.keyboard.press("ArrowRight");
  await expect(section.getByRole("tab", { name: "Expert" })).toBeFocused();
  await expect(section.getByText("Expert draft: largest contentful paint is 6 seconds.")).toBeVisible();
  await expect(section.getByText(`To: ${SEEDED_RECIPIENT}`)).toBeVisible();
});

test("opens the first email in the user's own email app", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  const link = outreach(page).getByRole("link", { name: "Open the first email in your email app" });
  const href = (await link.getAttribute("href")) ?? "";
  expect(href.startsWith(`mailto:${SEEDED_RECIPIENT}?subject=`)).toBe(true);
  const url = new URL(href);
  expect(url.searchParams.get("subject")).toBe(SEEDED_SUBJECTS[0]);
  expect(url.searchParams.get("body")).toContain("Friendly draft about the bakery site.");
});

test("choosing a subject threads the follow ups under it", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  const section = outreach(page);
  await section.getByText(SEEDED_SUBJECTS[2]).click();
  await expect(section.getByText(`Re: ${SEEDED_SUBJECTS[2]}`)).toHaveCount(2);

  const { pool } = createTestAuth();
  try {
    await expect
      .poll(async () => (await draftBodies(pool, leadId)).map((d) => d.subject))
      .toEqual([
        SEEDED_SUBJECTS[2],
        SEEDED_SUBJECTS[2],
        SEEDED_SUBJECTS[2],
        `Re: ${SEEDED_SUBJECTS[2]}`,
        `Re: ${SEEDED_SUBJECTS[2]}`,
      ]);
  } finally {
    await pool.end();
  }
  await page.reload();
  await expect(outreach(page).getByRole("radio", { name: SEEDED_SUBJECTS[2] })).toBeChecked();
});

test("edits a draft and keeps the change", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  const section = outreach(page);
  await section.getByRole("button", { name: "Edit the friendly first email" }).click();
  const field = section.getByRole("textbox", { name: "Edit the friendly first email" });
  await field.fill("Hi there,\n\nI rewrote this in my own words for the bakery.\n\nBest,\nErin Tester");
  await section.getByRole("button", { name: "Save" }).click();
  await expect(section.getByText("I rewrote this in my own words for the bakery.")).toBeVisible();

  const { pool } = createTestAuth();
  try {
    await expect
      .poll(async () => (await draftBodies(pool, leadId)).some((d) => d.body.includes("in my own words")))
      .toBe(true);
  } finally {
    await pool.end();
  }
  await page.reload();
  await expect(outreach(page).getByText("I rewrote this in my own words for the bakery.")).toBeVisible();
});

test("links to the cold email rules", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  await expect(outreach(page).getByRole("link", { name: "Cold email rules" })).toHaveAttribute("href", "/help/cold-email");
});
