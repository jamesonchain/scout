import { expect, test } from "@playwright/test";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// A scanned lead with a phone but no email gets chat messages and a call
// script instead of emails. The offline AI writes them, so nothing is paid.
const STATE = `e2e/.auth/messages-${process.pid}.json`;
const PHONE = "020 7946 0018";
const INTERNATIONAL = "+442079460018";

// AI writing is off until it is turned back on (AI_ENABLED); templates cover outreach meanwhile.
test.skip(process.env.E2E_AI_ENABLED !== "true", "AI writing is off; set E2E_AI_ENABLED=true to run");
test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let leadId = "";

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "messages");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    leadId = (await seedCompletedSearchWithLeads(pool, workspaceId, user.id)).leadIds[0];
    await pool.query(
      `update businesses set phone = $2, country_code = 'GB', email = null where id = (select business_id from leads where id = $1)`,
      [leadId, PHONE],
    );
    // It publishes WhatsApp on the same number; a landline alone gets no WhatsApp button.
    await pool.query(
      `insert into business_contacts (id, business_id, kind, value, source, source_url, confidence)
       values ('ctc_e2e' || substr(md5(random()::text), 1, 16), (select business_id from leads where id = $1), 'whatsapp', '442079460018', 'website', 'https://crustandcrumb.example/contact', 'high')`,
      [leadId],
    );
  } finally {
    await pool.end();
  }
});

const outreach = (page: import("@playwright/test").Page) =>
  page.locator("section", { has: page.getByRole("heading", { name: "Outreach", exact: true }) });

test("a lead with a phone but no email offers to write messages", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  const section = outreach(page);
  await expect(section.getByText("Write the first message")).toBeVisible();
  await expect(section.getByRole("button", { name: "Write messages" })).toBeEnabled();
  await expect(section.getByRole("button", { name: "Write emails" })).toHaveCount(0);
});

test("writes a short opener with WhatsApp, SMS and call buttons", async ({ page }) => {
  await page.goto(`/leads/${leadId}`);
  const section = outreach(page);
  await section.getByRole("button", { name: "Write messages" }).click();

  const opener = section.getByLabel("First message");
  await expect(opener).toBeVisible({ timeout: 15_000 });
  expect((await opener.inputValue()).length).toBeLessThanOrEqual(300);
  await expect(section.getByLabel("Follow up 1")).toBeVisible();
  await expect(section.getByLabel("Follow up 2")).toBeVisible();

  const whatsapp = section.getByRole("link", { name: /Open in WhatsApp/ }).first();
  const href = (await whatsapp.getAttribute("href")) ?? "";
  expect(href.startsWith(`https://wa.me/${INTERNATIONAL.slice(1)}?text=`)).toBe(true);
  expect(new URL(href).searchParams.get("text")).toBe(await opener.inputValue());

  await expect(section.getByRole("button", { name: "Copy SMS text" }).first()).toBeVisible();
  await expect(section.getByRole("link", { name: "Call", exact: true }).first()).toHaveAttribute("href", `tel:${INTERNATIONAL}`);
  await expect(section.getByText(/how much does it cost\?/i)).toBeVisible();
});
