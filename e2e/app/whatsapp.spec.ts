import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

// WhatsApp only when the business publishes it, a "may work" note for a
// mobile where WhatsApp is common, and Call for everything else. The
// outreach tab and the outreach log's "How" start on the best channel the
// lead has: confirmed WhatsApp, then email, then a call.
const STATE = `e2e/.auth/whatsapp-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

const leads = { usLandline: "", ngConfirmed: "", ngPossible: "", ukMobileEmail: "" };

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "whatsapp");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    const workspaceId = await workspaceIdFor(pool, user.id);
    const ids = [
      ...(await seedCompletedSearchWithLeads(pool, workspaceId, user.id)).leadIds,
      ...(await seedCompletedSearchWithLeads(pool, workspaceId, user.id)).leadIds,
    ];
    [leads.usLandline, leads.ngConfirmed, leads.ngPossible, leads.ukMobileEmail] = ids;
    const setBusiness = (leadId: string, phone: string, country: string, email: string | null = null) =>
      pool.query(
        `update businesses set phone = $2, country_code = $3, email = $4, enriched_at = now(), city = 'Somewhere'
         where id = (select business_id from leads where id = $1)`,
        [leadId, phone, country, email],
      );
    await setBusiness(leads.usLandline, "(512) 472-1234", "US");
    await setBusiness(leads.ngConfirmed, "0803 123 4567", "NG");
    await setBusiness(leads.ngPossible, "0803 765 4321", "NG");
    // Neither has a website, so their outreach offers a mockup (and their pages don't wait on a scan).
    await pool.query(
      `update businesses set website = null, domain = null where id in (select business_id from leads where id = any($1))`,
      [[leads.ngConfirmed, leads.ngPossible]],
    );
    await setBusiness(leads.ukMobileEmail, "07911 123456", "GB", "hello@ukshop.example");
    // The Nigerian business links to WhatsApp from its own contact page.
    await pool.query(
      `insert into business_contacts (id, business_id, kind, value, source, source_url, confidence)
       values ($1, (select business_id from leads where id = $2), 'whatsapp', '2348031234567', 'website', 'https://shop.example/contact', 'high')`,
      [`ctc_e2e${randomUUID().replace(/-/g, "").slice(0, 16)}`, leads.ngConfirmed],
    );
    await pool.query(`update leads set unlocked_at = now() where id = any($1)`, [Object.values(leads)]);
  } finally {
    await pool.end();
  }
});

const outreach = (page: Page) => page.locator("section", { has: page.getByRole("heading", { name: "Outreach", exact: true }) });
const channel = (page: Page) => outreach(page).getByRole("group", { name: "Channel" });
const how = (page: Page) => page.locator("#log-channel");

test("a US office line is call only: no WhatsApp, and the call script opens first", async ({ page }) => {
  await page.goto(`/leads/${leads.usLandline}`);
  await expect(channel(page).getByRole("button", { name: "Call script" })).toHaveAttribute("aria-pressed", "true");
  await expect(how(page)).toHaveText("Phone call");
  await expect(page.getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);
  const script = outreach(page).getByRole("textbox", { name: "Script" });
  for (const part of ["Why I'm calling", "A question for them", "Ask for a short meeting", 'If they say "send me an email"', "If they say they're not interested"]) {
    await expect(script).toHaveValue(new RegExp(part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  // The text tab can't promise WhatsApp, so it's called SMS.
  await expect(channel(page).getByRole("button", { name: "SMS", exact: true })).toBeVisible();
});

test("a Nigerian mobile with WhatsApp on its site is confirmed, says where, and starts on WhatsApp", async ({ page }) => {
  await page.goto(`/leads/${leads.ngConfirmed}`);
  await expect(channel(page).getByRole("button", { name: "WhatsApp or SMS" })).toHaveAttribute("aria-pressed", "true");
  await expect(how(page)).toHaveText("WhatsApp");
  await expect(outreach(page).getByRole("link", { name: /Open in WhatsApp/ })).toHaveAttribute("href", /^https:\/\/wa\.me\/2348031234567/);
  await expect(outreach(page)).toContainText("WhatsApp found on its website (shop.example/contact)");
});

test("a Nigerian mobile without a link may be on WhatsApp, but Call comes first", async ({ page }) => {
  await page.goto(`/leads/${leads.ngPossible}`);
  await expect(channel(page).getByRole("button", { name: "Call script" })).toHaveAttribute("aria-pressed", "true");
  await expect(how(page)).toHaveText("Phone call");
  await expect(page.getByRole("link", { name: /Open in WhatsApp/ })).toHaveCount(0);
  await expect(page.getByText("WhatsApp may work, not confirmed").first()).toBeVisible();

  await channel(page).getByRole("button", { name: "WhatsApp or SMS" }).click();
  await expect(outreach(page).getByRole("link", { name: /^Call/ })).toHaveAttribute("href", "tel:+2348037654321");
  await expect(outreach(page).getByRole("link", { name: /Try WhatsApp/ })).toBeVisible();
  await expect(outreach(page)).toContainText("WhatsApp may work, not confirmed");
});

test("a UK mobile with an email starts on email, and WhatsApp is only possible", async ({ page }) => {
  await page.goto(`/leads/${leads.ukMobileEmail}`);
  await expect(channel(page).getByRole("button", { name: "Email" })).toHaveAttribute("aria-pressed", "true");
  await expect(how(page)).toHaveText("Email");
  await expect(page.getByRole("link", { name: /Open in WhatsApp/ })).toHaveCount(0);
  await expect(page.getByText("WhatsApp may work, not confirmed").first()).toBeVisible();
});

test("the Leads table offers WhatsApp only for the published number", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/leads");
  // Phone cards show Call, WhatsApp and Email buttons for what each lead has.
  const whatsappButtons = page.getByRole("link", { name: /^WhatsApp / });
  await expect(whatsappButtons).toHaveCount(1);
  await expect(whatsappButtons.first()).toHaveAttribute("href", "https://wa.me/2348031234567");
});
