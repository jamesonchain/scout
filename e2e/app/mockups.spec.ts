import { expect, test, type Page } from "@playwright/test";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";
import { dealForLead } from "../support/seed-pipeline";

// The mockup step: promoted on the lead page and the pipeline card once the
// lead replies (never before), an example design for a business with no
// website that invents nothing, and sharing it logs to the outreach log.
const STATE = `e2e/.auth/mockups-${process.pid}.json`;
const NAME = "Mama Put Kitchen";

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE, permissions: ["clipboard-read", "clipboard-write"] });

let leadId = "";

async function withPool<T>(task: (pool: ReturnType<typeof createTestAuth>["pool"]) => Promise<T>): Promise<T> {
  const { pool } = createTestAuth();
  try {
    return await task(pool);
  } finally {
    await pool.end();
  }
}

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "mockups");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  await withPool(async (pool) => {
    const workspaceId = await workspaceIdFor(pool, user.id);
    [leadId] = (await seedCompletedSearchWithLeads(pool, workspaceId, user.id)).leadIds;
    // A restaurant with no website: the listing has its name, category, city, phone, hours and rating.
    await pool.query(
      `update businesses set name = $2, category = 'Restaurant', city = 'Lagos', country_code = 'NG', phone = '0803 555 0101',
         website = null, domain = null, rating = 4.6, review_count = 212, enriched_at = now(),
         raw = '{"hours": ["Monday: 9 AM to 9 PM", "Tuesday: 9 AM to 9 PM"]}'::jsonb
       where id = (select business_id from leads where id = $1)`,
      [leadId, NAME],
    );
    await pool.query(`update leads set unlocked_at = now() where id = $1`, [leadId]);
  });
});

const prompt = (page: Page) => page.getByRole("region", { name: /interested|ready to share|Mockup shared/ });
const history = (page: Page) => page.getByRole("list", { name: "Outreach so far" });

async function logOutcome(page: Page, outcome: string) {
  await page.locator("#log-status").click();
  await page.getByRole("option", { name: outcome, exact: true }).click();
  await page.getByRole("button", { name: "Log it" }).click();
  await expect(history(page)).toContainText(outcome);
}

test("before a reply, the mockup is only in the lead page menu", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  await logOutcome(page, "Sent, waiting");
  await expect.poll(() => withPool(async (pool) => (await dealForLead(pool, leadId))?.stage)).toBe("contacted");

  await page.reload();
  await expect(page.getByRole("heading", { name: NAME, level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create mockup" })).toHaveCount(0);
  await page.getByRole("button", { name: "More actions" }).click();
  await expect(page.getByRole("menuitem", { name: "Create mockup" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/pipeline");
  await expect(page.getByRole("button", { name: new RegExp(NAME) })).toBeVisible();
  await expect(page.getByRole("link", { name: /Create mockup/ })).toHaveCount(0);
});

test("a logged reply promotes Create mockup on the lead page and the pipeline card", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  await logOutcome(page, "Replied");
  await expect.poll(() => withPool(async (pool) => (await dealForLead(pool, leadId))?.stage)).toBe("replied");

  await page.reload();
  await expect(prompt(page)).toContainText("They're interested");
  await expect(prompt(page).getByRole("link", { name: "Create mockup" })).toHaveAttribute("href", `/leads/${leadId}/mockup`);

  await page.goto("/pipeline");
  const replied = page.getByRole("region", { name: /^Replied\b/ });
  await expect(replied.getByRole("button", { name: new RegExp(NAME) })).toBeVisible();
  await expect(replied.getByRole("link", { name: `Create mockup for ${NAME}` })).toHaveAttribute("href", `/leads/${leadId}/mockup`);
});

test("a lead with no website gets an example design with nothing invented", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  await prompt(page).getByRole("link", { name: "Create mockup" }).click();
  await expect(page.getByRole("heading", { name: `Example design for ${NAME}`, level: 1 })).toBeVisible();

  const preview = page.getByRole("region", { name: "Preview" });
  // The listing's facts...
  await expect(preview).toContainText("Restaurant in Lagos");
  await expect(preview).toContainText("Rated 4.6 out of 5 from 212");
  await expect(preview).toContainText("Monday: 9 AM to 9 PM");
  // ...and placeholders for everything else: no services, prices or reviews made up.
  await expect(preview).toContainText("[Service name]");
  await expect(preview).toContainText(`[A few lines about ${NAME}`);
  await expect(preview.locator("[data-placeholder]").first()).toBeVisible();
  await expect(preview).not.toContainText(/[$£€₦]\s?\d/);

  // Tweaks show straight away.
  await page.getByLabel("Headline", { exact: true }).fill("Home cooked Nigerian food in Ikeja");
  await expect(preview.getByRole("heading", { name: "Home cooked Nigerian food in Ikeja" })).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Mockup saved.")).toBeVisible();
});

test("sharing logs to the outreach log, then offers Proposal and Price this job", async ({ page }) => {
  await page.goto(`/leads/${leadId}/mockup`);
  await expect(page.getByLabel("Headline", { exact: true })).toHaveValue("Home cooked Nigerian food in Ikeja");
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText("Link copied. Logged in the outreach log.")).toBeVisible();
  const next = page.getByRole("region", { name: /Mockup shared/ });
  await expect(next.getByRole("button", { name: "Move to Proposal" })).toBeVisible();
  await expect(next.getByRole("link", { name: "Price this job" })).toBeVisible();

  const slug = await withPool(async (pool) => {
    const { rows } = await pool.query(`select slug, shared_at from mockups where lead_id = $1`, [leadId]);
    expect(rows[0]?.shared_at).not.toBeNull();
    return rows[0].slug as string;
  });
  // The message to send has the link in it.
  await expect(page.getByRole("textbox", { name: /Message/ })).toHaveValue(new RegExp(`/m/${slug}`));

  await next.getByRole("button", { name: "Move to Proposal" }).click();
  await expect(page.getByText("Moved to Proposal.")).toBeVisible();
  await expect.poll(() => withPool(async (pool) => (await dealForLead(pool, leadId))?.stage)).toBe("proposal");

  await page.goto(`/leads/${leadId}`);
  await expect(history(page)).toContainText("Shared the mockup link");

  // The shared link opens without signing in.
  const visitor = await page.context().browser()!.newContext({ storageState: { cookies: [], origins: [] } });
  const pub = await visitor.newPage();
  await pub.goto(`/m/${slug}`);
  await expect(pub.getByText("Not a live website")).toBeVisible();
  await expect(pub.getByRole("heading", { name: "Home cooked Nigerian food in Ikeja" })).toBeVisible();
  await visitor.close();
});
