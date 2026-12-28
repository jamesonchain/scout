import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { leadOpportunity, leadSiteNeed, NO_WEBSITE_NEED } from "../../src/lib/leads/opportunity";
import { opportunityLabel } from "../../src/lib/score";
import { EL_PADRINO, NO_WEBSITE_LEAD } from "../../src/lib/scores/__fixtures__/score-cases";
import { websiteHealth, websiteNeed } from "../../src/lib/scores/website-health";
import { seedReport } from "../support/seed-reports";
import { E2E_BUSINESS_DOMAIN, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// One score, one meaning: El Padrino's website health is 85 on the lead
// page, the report, the PDF and the templates, and its Opportunity Score is
// a separate number, labelled as Opportunity. A lead with no website shows
// "No website" instead of a health number.
const STATE = `e2e/.auth/scores-${process.pid}.json`;
const LISTING = { rating: 4.4, reviewCount: 120, reach: "email" as const };
// The lead without a website has a phone only.
const NO_SITE_LISTING = { ...LISTING, reach: "phone" as const };
const HEALTH = websiteHealth(EL_PADRINO.categoryScores)!;
const OPPORTUNITY = leadOpportunity({ siteNeed: leadSiteNeed({ hasWebsite: true, categoryScores: EL_PADRINO.categoryScores })!, ...LISTING });
const NO_SITE_OPPORTUNITY = leadOpportunity({ siteNeed: NO_WEBSITE_NEED, ...NO_SITE_LISTING });

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let leadId = "";
let noSiteLeadId = "";
let slug = "";

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "scores");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  const tag = randomUUID().replace(/-/g, "").slice(0, 12);
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    const domain = `elpadrino-${tag}.${E2E_BUSINESS_DOMAIN}`;
    const businessId = `biz_e2escore${tag}`;
    const scanId = `scan_e2escore${tag}`;
    leadId = `lead_e2escore${tag}`;
    await pool.query(
      `insert into businesses (id, name, domain, website, email, phone, category, city, rating, review_count, enriched_at, source, source_id)
       values ($1, $2, $3, $4, 'hello@elpadrino.example', '+234 803 000 0000', 'Restaurant', $5, $6, $7, now(), 'osm', $8)`,
      [businessId, EL_PADRINO.name, domain, `https://${domain}`, EL_PADRINO.city, LISTING.rating, LISTING.reviewCount, `e2e:score:${tag}`],
    );
    await pool.query(
      `insert into scans (id, business_id, domain, url, status, opportunity_score, category_scores, completed_at, expires_at)
       values ($1, $2, $3, $4, 'completed', $5, $6, now(), now() + interval '14 days')`,
      [scanId, businessId, domain, `https://${domain}`, websiteNeed(HEALTH), JSON.stringify(EL_PADRINO.categoryScores)],
    );
    await pool.query(
      `insert into issues (id, scan_id, category, severity, code, title, description, fix, sort_order)
       values ($1, $2, 'conversion', 'high', 'no_booking', 'No way to book a table', 'There is no clear way to book a table.', 'Add a booking button to every page.', 0)`,
      [`iss_e2escore${tag}`, scanId],
    );
    await pool.query(
      `insert into leads (id, workspace_id, business_id, latest_scan_id, opportunity_score, unlocked_at) values ($1, $2, $3, $4, $5, now())`,
      [leadId, workspaceId, businessId, scanId, OPPORTUNITY],
    );
    slug = (await seedReport(pool, { workspaceId, leadId, userId: user.id })).slug;

    const noSiteBusinessId = `biz_e2enosite${tag}`;
    noSiteLeadId = `lead_e2enosite${tag}`;
    await pool.query(
      `insert into businesses (id, name, phone, category, city, rating, review_count, enriched_at, source, source_id)
       values ($1, $2, '+234 803 000 0001', 'Restaurant', $3, $4, $5, now(), 'osm', $6)`,
      [noSiteBusinessId, NO_WEBSITE_LEAD.name, NO_WEBSITE_LEAD.city, LISTING.rating, LISTING.reviewCount, `e2e:nosite:${tag}`],
    );
    await pool.query(`insert into leads (id, workspace_id, business_id, opportunity_score, unlocked_at) values ($1, $2, $3, $4, now())`, [
      noSiteLeadId,
      workspaceId,
      noSiteBusinessId,
      NO_SITE_OPPORTUNITY,
    ]);
  } finally {
    await pool.end();
  }
});

test("the lead page shows website health 85 and a separate Opportunity Score", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  const health = page.locator("[data-slot=card]", { has: page.getByText("Website health", { exact: true }) });
  await expect(health.getByText(`Website health ${HEALTH} out of 100, in good shape`)).toBeAttached();
  await expect(health).not.toContainText(/priority|Hot lead|Warm lead/);
  await expect(page.getByText("Website score")).toHaveCount(0);

  const opportunity = page.locator("[data-slot=card]", { has: page.getByText("Opportunity Score", { exact: true }) });
  await expect(opportunity).toContainText(`${OPPORTUNITY}${opportunityLabel(OPPORTUNITY)}`);
  await expect(opportunity).toContainText(`Website health ${HEALTH}/100`);
});

test("the leads table shows the same Opportunity Score", async ({ page }) => {
  await page.goto("/leads");
  await expect(page.getByRole("row", { name: new RegExp(EL_PADRINO.name) })).toContainText(String(OPPORTUNITY));
});

test("the weak website email quotes the same health", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  const outreach = page.locator("section", { has: page.getByRole("heading", { name: "Outreach", exact: true }) });
  await outreach.getByRole("combobox", { name: "Template" }).click();
  await page.getByRole("option", { name: /Weak or outdated website/ }).click();
  await expect(outreach.getByRole("textbox", { name: "Message" })).toHaveValue(/website health of 85 out of 100/);
});

test.describe("the prospect's report", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("the web report shows the same health", async ({ page }) => {
    await page.goto(`/r/${slug}`);
    await expect(page.getByText(`Website health ${HEALTH} out of 100, in good shape`)).toBeAttached();
  });

  test("the PDF renders from the same scan", async ({ request }) => {
    const response = await request.get(`/r/${slug}/pdf`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
  });
});

test("a lead with no website says No website instead of a health number, and keeps its Opportunity Score", async ({ page }) => {
  await page.goto(`/leads/${noSiteLeadId}`);
  await expect(page.getByText("Website health:")).toBeVisible();
  await expect(page.getByText("No website", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/Website health \d+ out of 100/)).toHaveCount(0);
  await expect(page.getByText(`Opportunity Score ${NO_SITE_OPPORTUNITY} out of 100`)).toBeAttached();
});
