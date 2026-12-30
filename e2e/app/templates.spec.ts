import { expect, test, type Page } from "@playwright/test";
import { creditBalance } from "../support/seed-billing";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

const SEND_IT_YOURSELF = "Scout never sends messages for you. You send each one yourself.";

// Outreach from templates: filled with the lead's real details, sent from
// the person's own email app or WhatsApp, and logged with a follow up.
// No AI and no paid call runs.
const STATE = `e2e/.auth/templates-${process.pid}.json`;
const EMAIL = "hello@crustandcrumb.example";
// A UK mobile: WhatsApp may work there, but the business doesn't publish it, so it's "Try WhatsApp".
const PHONE = "07911 123018";

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE, permissions: ["clipboard-read", "clipboard-write"] });

let scannedLeadId = "";
let noWebsiteLeadId = "";
let unreachableLeadId = "";
let workspaceId = "";

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "templates");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();

  const { pool } = createTestAuth();
  try {
    workspaceId = await workspaceIdFor(pool, user.id);
    const seeded = await seedCompletedSearchWithLeads(pool, workspaceId, user.id);
    [scannedLeadId, noWebsiteLeadId, unreachableLeadId] = seeded.leadIds;
    await pool.query(
      `update businesses set email = $2, phone = $3, country_code = 'GB', city = 'Portland'
       where id = (select business_id from leads where id = $1)`,
      [scannedLeadId, EMAIL, PHONE],
    );
    // A scan unlocks a lead; the seed skips the scan itself.
    await pool.query(`update leads set unlocked_at = now() where id = $1`, [scannedLeadId]);
    await pool.query(
      `update businesses set website = null, domain = null, phone = $2, country_code = 'GB', city = 'Portland'
       where id = (select business_id from leads where id = $1)`,
      [noWebsiteLeadId, PHONE],
    );
    // Looked up, and nothing found: no website, phone, email or social page.
    await pool.query(
      `update businesses set website = null, domain = null, enriched_at = now(), city = 'Portland'
       where id = (select business_id from leads where id = $1)`,
      [unreachableLeadId],
    );
  } finally {
    await pool.end();
  }
});

const outreach = (page: Page) => page.locator("section", { has: page.getByRole("heading", { name: "Outreach", exact: true }) });

test("fills the recommended template with the lead's details and its report link", async ({ page }) => {
  await page.goto(`/leads/${scannedLeadId}`);
  const panel = outreach(page);
  // The top issue is about phones, so the mobile email is recommended.
  await expect(panel.getByRole("combobox", { name: "Template" })).toHaveText(/Slow or broken on mobile · Recommended/);
  const body = panel.getByRole("textbox", { name: "Message" });
  await expect(body).toHaveValue(/^Hi Crust & Crumb Bakery team,/);
  // Where Scout found it, not "searching for bakeries in Portland".
  await expect(body).toHaveValue(/I found Crust & Crumb Bakery[\w ]* and opened your website on my phone\. I noticed that phones show a shrunken desktop page\./);
  await expect(body).not.toHaveValue(/searching for|looking for/);
  // The report is created on the first visit, then linked.
  await expect(body).toHaveValue(/http:\/\/localhost:\d+\/r\/[\w-]+/);
  await expect(panel.getByRole("textbox", { name: "Subject" })).toHaveValue("Crust & Crumb Bakery on a phone");
  await expect(panel.getByText(SEND_IT_YOURSELF)).toBeVisible();
});

test("switches a template between the Friendly and Formal tones", async ({ page }) => {
  await page.goto(`/leads/${scannedLeadId}`);
  const panel = outreach(page);
  const body = panel.getByRole("textbox", { name: "Message" });
  // A bakery opens Friendly.
  await expect(panel.getByRole("button", { name: "Friendly" })).toHaveAttribute("aria-pressed", "true");
  await expect(body).toHaveValue(/^Hi Crust & Crumb Bakery team,[\s\S]*\nThanks,\n/);
  await panel.getByRole("button", { name: "Formal" }).click();
  await expect(body).toHaveValue(/^Dear Crust & Crumb Bakery team,[\s\S]*\nKind regards,\n/);
  await body.fill("Dear Crust & Crumb Bakery team,\n\nMy own formal words.");
  await panel.getByRole("button", { name: "Friendly" }).click();
  await expect(body).toHaveValue(/^Hi Crust & Crumb Bakery team,/);
  // Edits are kept per tone.
  await panel.getByRole("button", { name: "Formal" }).click();
  await expect(body).toHaveValue("Dear Crust & Crumb Bakery team,\n\nMy own formal words.");
});

test("opens the edited email in the person's own email app and logs it", async ({ page }) => {
  await page.goto(`/leads/${scannedLeadId}`);
  const panel = outreach(page);
  const body = panel.getByRole("textbox", { name: "Message" });
  await expect(body).toHaveValue(/\/r\//);
  await body.fill("Hi Crust & Crumb Bakery team,\n\nA quick hello from Portland.");

  const open = panel.getByRole("link", { name: "Open in email app" });
  const href = await open.getAttribute("href");
  expect(href).toMatch(/^mailto:hello@crustandcrumb\.example\?subject=Crust%20%26%20Crumb%20Bakery%20on%20a%20phone/);
  expect(decodeURIComponent(href!.split("body=")[1]!)).toContain("A quick hello from Portland.");

  await open.click();
  await expect(page.getByText("Logged in the outreach log")).toBeVisible();
  await expect(page.getByText(/Follow up suggested for/)).toBeVisible();
  await page.reload();
  await expect(panel.getByText("“Slow or broken on mobile” template, opened in an email app")).toBeVisible();
  // The next email Scout recommends is the first follow up.
  await expect(panel.getByRole("combobox", { name: "Template" })).toHaveText(/Follow up 1 · Recommended/);
});

test("copies a text message and opens WhatsApp with it prefilled", async ({ page }) => {
  await page.goto(`/leads/${scannedLeadId}`);
  const panel = outreach(page);
  await panel.getByRole("button", { name: "WhatsApp or SMS" }).click();
  const text = panel.getByRole("textbox", { name: "Message" });
  // A greeting by the sender's clock, who they are, and where Scout found the business.
  await expect(text).toHaveValue(/^(Hello|Good (morning|afternoon|evening))! I'm Erin, an? [\w ]+\. I found Crust & Crumb Bakery/);
  await expect(text).toHaveValue(/If not, no worries, I won't message again\.$/);
  await expect(text).not.toHaveValue(/Reply STOP|workspace/);
  expect((await text.inputValue()).length).toBeLessThanOrEqual(300);
  // No sender profile saved yet: a clear prompt before copying, quoting the fallback intro.
  await expect(panel.getByText("Complete your sender profile before you copy this.")).toBeVisible();
  await expect(panel.getByText(/Right now it introduces you as “I'm Erin, an? [\w ]+”/)).toBeVisible();
  await expect(panel.getByText(SEND_IT_YOURSELF)).toBeVisible();

  const whatsapp = panel.getByRole("link", { name: /Try WhatsApp/ });
  expect(await whatsapp.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/447911123018\?text=(Hello|Good%20)/);

  await panel.getByRole("button", { name: "Copy SMS text" }).click();
  await expect(panel.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^(Hello|Good (morning|afternoon|evening))! I'm Erin/);
  await expect(page.getByText("Logged in the outreach log")).toBeVisible();
  await page.reload();
  await expect(panel.getByText("“Short opener” template, copied as a text message")).toBeVisible();
});

test("a plain SMS to a UK business ends with a STOP line, WhatsApp keeps the polite one", async ({ page }) => {
  const setCountry = async (code: string | null) => {
    const { pool } = createTestAuth();
    try {
      await pool.query(`update businesses set country_code = $2 where id = (select business_id from leads where id = $1)`, [scannedLeadId, code]);
    } finally {
      await pool.end();
    }
  };
  // Seeded as a UK business (a +44 number).
  try {
    await page.goto(`/leads/${scannedLeadId}`);
    const panel = outreach(page);
    await panel.getByRole("button", { name: "WhatsApp or SMS" }).click();
    await expect(panel.getByText(/Copied as an SMS, the last line becomes “Reply STOP to opt out\.”/)).toBeVisible();
    const whatsapp = decodeURIComponent((await panel.getByRole("link", { name: /Try WhatsApp/ }).getAttribute("href"))!);
    expect(whatsapp).toContain("If not, no worries, I won't message again.");
    expect(whatsapp).not.toContain("Reply STOP");
    await panel.getByRole("button", { name: "Copy SMS text" }).click();
    const sms = await page.evaluate(() => navigator.clipboard.readText());
    expect(sms).toContain("Reply STOP to opt out.");
    expect(sms).not.toContain("no worries");
    expect(sms.length).toBeLessThanOrEqual(300);

    // Nigeria asks for no STOP line, so the text keeps the human one. The UK number doesn't read as Nigerian, so it's text only.
    await setCountry("NG");
    await page.reload();
    await panel.getByRole("button", { name: "SMS", exact: true }).click();
    await expect(panel.getByText(/Copied as an SMS/)).toHaveCount(0);
    await panel.getByRole("button", { name: "Copy SMS text" }).click();
    await expect(panel.getByRole("button", { name: "Copied" })).toBeVisible();
    const nigeria = await page.evaluate(() => navigator.clipboard.readText());
    expect(nigeria).toContain("If not, no worries, I won't message again.");
    expect(nigeria).not.toContain("Reply STOP");
  } finally {
    await setCountry("GB");
  }
});

test("each contact found sends the chosen template", async ({ page }) => {
  await page.goto(`/leads/${scannedLeadId}`);
  const contacts = page.locator("[data-slot=card]", { has: page.getByText("Contacts found", { exact: true }) });
  const email = contacts.getByRole("link", { name: /Open in email app/ });
  await expect(email).toHaveAttribute("href", /^mailto:hello@crustandcrumb\.example\?subject=/);
  await expect(contacts.getByRole("link", { name: "Call" })).toHaveAttribute("href", "tel:+447911123018");
  await expect(contacts.getByRole("link", { name: /Try WhatsApp/ })).toHaveAttribute("href", /^https:\/\/wa\.me\/447911123018\?text=(Hello|Good%20)/);
  await contacts.getByRole("button", { name: "Copy email" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL);
});

test("a lead with no website is unlocked with one credit before templates", async ({ page }) => {
  const { pool } = createTestAuth();
  try {
    const before = await creditBalance(pool, workspaceId);
    await page.goto(`/leads/${noWebsiteLeadId}`);
    const panel = outreach(page);
    await expect(panel.getByText("Unlock this lead to use templates")).toBeVisible();
    await panel.getByRole("button", { name: "Unlock for 1 credit" }).click();
    // A phone and no email, and the business doesn't publish WhatsApp: the call script first.
    await expect(panel.getByRole("combobox", { name: "Template" })).toHaveText(/Call script · Recommended/);
    await expect(panel.getByRole("textbox", { name: "Script" })).toHaveValue(/I couldn't find a website for /);
    // No email: no Email tab, and a note naming the channel Scout found instead.
    await expect(panel.getByText("No email found for this business. Call them instead.")).toBeVisible();
    await expect(panel.getByRole("button", { name: "Email", exact: true })).toHaveCount(0);
    // Messages offer a mockup instead of a report.
    await panel.getByRole("button", { name: "WhatsApp or SMS" }).click();
    await expect(panel.getByRole("combobox", { name: "Template" })).toHaveText(/Short opener · Recommended/);
    const message = panel.getByRole("textbox", { name: "Message" });
    await expect(message).toHaveValue(/couldn't see a website\. I can put together a quick mockup so you can see what a site could look like\. If you like it, I'd build it for you\./);
    await expect(message).not.toHaveValue(/\bfree\b/i);
    // When the lead writes back, the reply explains the mockup comes first and the website is paid.
    await panel.getByRole("combobox", { name: "Template" }).click();
    await page.getByRole("option", { name: "Reply: they answered" }).click();
    await expect(message).toHaveValue(/Thanks for getting back to me\. The mockup is free, so you see the idea first\. If you like it, I'd build the site as a paid project/);
    await expect(message).toHaveValue(/online bookings too\? Happy to do a short call too\. No pressure either way\.$/);
    expect(await creditBalance(pool, workspaceId)).toBe(before - 1);
  } finally {
    await pool.end();
  }
});

test("a lead Scout can't reach unlocks without using a credit", async ({ page }) => {
  const { pool } = createTestAuth();
  try {
    const before = await creditBalance(pool, workspaceId);
    await page.goto(`/leads/${unreachableLeadId}`);
    await expect(page.getByText("No contact found").first()).toBeVisible();
    const panel = outreach(page);
    await panel.getByRole("button", { name: "Unlock at no cost" }).click();
    await expect(panel.getByRole("button", { name: "Unlock at no cost" })).toBeHidden();
    expect(await creditBalance(pool, workspaceId)).toBe(before);
    const { rows } = await pool.query(`select count(*)::int n from credit_ledger where lead_id = $1`, [unreachableLeadId]);
    expect(rows[0].n).toBe(0);
  } finally {
    await pool.end();
  }
});

test("a lead found only on Instagram gets a short direct message to paste there", async ({ page }) => {
  const { pool } = createTestAuth();
  const instagram = "https://www.instagram.com/hearthloafco/";
  try {
    await pool.query(
      `update businesses set socials = $2::jsonb where id = (select business_id from leads where id = $1)`,
      [unreachableLeadId, JSON.stringify([{ type: "instagram", url: instagram }])],
    );
    await page.goto(`/leads/${unreachableLeadId}`);
    const panel = outreach(page);
    await expect(panel.getByRole("button", { name: "Instagram or Facebook" })).toHaveAttribute("aria-pressed", "true");
    await expect(panel.getByRole("combobox", { name: "Template" })).toHaveText(/Direct message · Recommended/);
    const message = await panel.getByRole("textbox", { name: "Message" }).inputValue();
    expect(message).toContain("Hearth Loaf Co");
    expect(message.length).toBeLessThanOrEqual(300);
    await expect(panel.getByText("No email found for this business. Message them on Instagram instead.")).toBeVisible();
    const button = panel.getByRole("link", { name: /Message on Instagram/ });
    await expect(button).toHaveAttribute("href", "https://ig.me/m/hearthloafco");
    const popup = page.context().waitForEvent("page");
    await button.click();
    await (await popup).close();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(message);
    await expect
      .poll(async () => (await pool.query(`select channel from outreach_log where lead_id = $1`, [unreachableLeadId])).rows.map((r) => r.channel))
      .toContain("instagram");
  } finally {
    await pool.end();
  }
});

test("a lead with an address gets directions and a walk in script", async ({ page }) => {
  const { pool } = createTestAuth();
  try {
    await pool.query(
      `update businesses set address = '41 Alder St, Portland, OR 97204' where id = (select business_id from leads where id = $1)`,
      [unreachableLeadId],
    );
  } finally {
    await pool.end();
  }
  await page.goto(`/leads/${unreachableLeadId}`);
  const panel = outreach(page);
  await panel.getByRole("button", { name: "In person" }).click();
  await expect(panel.getByRole("combobox", { name: "Template" })).toHaveText(/Walk in script · Recommended/);
  await expect(panel.getByRole("textbox", { name: "Script" })).toHaveValue(/thirty seconds[\s\S]*If they ask how much it costs/);
  const directions = panel.getByRole("link", { name: /Get directions/ });
  const href = new URL((await directions.getAttribute("href"))!);
  expect(href.searchParams.get("destination")).toBe("Hearth Loaf Co, 41 Alder St, Portland, OR 97204");
  await panel.getByRole("button", { name: "Copy script" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Opening\n(Hello|Good (morning|afternoon|evening))! Is the owner or manager in\? I'm Erin/);
});

test("a template edited in settings is used on leads, and can be reset", async ({ page }) => {
  await page.goto("/settings/templates");
  await page.getByRole("button", { name: "Breakup email" }).click();
  const form = page.locator("form", { has: page.getByRole("heading", { name: "Breakup email" }) });
  await expect(form.getByText(SEND_IT_YOURSELF)).toBeVisible();
  await form.getByRole("textbox", { name: "Message" }).fill("Hi {business} team,\n\nThanks for your time. {sender_name}");
  await form.getByRole("button", { name: "Save template" }).click();
  await expect(page.getByText("Template saved for your workspace.")).toBeVisible();
  await expect(form.getByText("Edited", { exact: true })).toBeVisible();

  await page.goto(`/leads/${scannedLeadId}`);
  const panel = outreach(page);
  await panel.getByRole("combobox", { name: "Template" }).click();
  await page.getByRole("option", { name: "Breakup email" }).click();
  await expect(panel.getByRole("textbox", { name: "Message" })).toHaveValue("Hi Crust & Crumb Bakery team,\n\nThanks for your time. Erin Tester");

  await page.goto("/settings/templates");
  await page.getByRole("button", { name: "Breakup email" }).click();
  await form.getByRole("button", { name: "Reset to default" }).click();
  await expect(page.getByText("Template reset to Scout's default.")).toBeVisible();
  await expect(form.getByText("Scout default", { exact: true })).toBeVisible();
  await expect(form.getByRole("textbox", { name: "Message" })).toHaveValue(/I haven't heard back, so I won't keep writing/);
});

test("templates sign with the sender profile", async ({ page }) => {
  await page.goto("/settings/outreach");
  const profile = page.locator("form#sender-profile");
  await profile.getByLabel("Your role").fill("brand designer");
  await profile.getByLabel("Business or studio name").fill("Northlight Studio");
  await profile.getByLabel("Your city").fill("Portland");
  await profile.getByLabel("Portfolio link").fill("https://northlight.example");
  await profile.getByLabel("What you do").fill("build simple, fast websites for local businesses");
  await profile.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Sender profile saved. Templates now sign with it.")).toBeVisible();

  await page.goto(`/leads/${scannedLeadId}`);
  const panel = outreach(page);
  await expect(panel.getByText("Complete your sender profile before you copy this.")).toHaveCount(0);
  await expect(panel.getByRole("textbox", { name: "Message" })).toHaveValue(/Erin Tester\nNorthlight Studio · https:\/\/northlight\.example/);
  await panel.getByRole("button", { name: "WhatsApp or SMS" }).click();
  await panel.getByRole("combobox", { name: "Template" }).click();
  await page.getByRole("option", { name: /Short opener/ }).click();
  // The lead is in Portland too.
  await expect(panel.getByRole("textbox", { name: "Message" })).toHaveValue(/! I'm Erin, a brand designer here in Portland\. I found Crust & Crumb Bakery/);
});

test("a chain branch is hidden from leads until asked for, and unlocks without a credit", async ({ page }) => {
  const { pool } = createTestAuth();
  const suffix = Math.random().toString(36).slice(2, 10);
  const businessId = `biz_e2echain${suffix}`;
  const leadId = `lead_e2echain${suffix}`;
  try {
    // No website and a phone: on its own it would cost a credit to unlock.
    await pool.query(
      `insert into businesses (id, name, phone, category, city, country_code, enriched_at, source, source_id)
       values ($1, 'KFC Adeola Odeku', '+234 809 222 2268', 'Fast food', 'Lagos', 'NG', now(), 'osm', $2)`,
      [businessId, `e2e:chain:${suffix}`],
    );
    await pool.query(`insert into leads (id, workspace_id, business_id) values ($1, $2, $3)`, [leadId, workspaceId, businessId]);

    await page.goto("/leads");
    await expect(page.getByText("Hidden 1 chain or franchise branch, which have their own marketing teams.")).toBeVisible();
    await expect(page.getByRole("link", { name: "KFC Adeola Odeku" })).toHaveCount(0);
    await page.getByRole("button", { name: "Show chains" }).click();
    await expect(page.getByRole("link", { name: "KFC Adeola Odeku" }).first()).toBeVisible();
    await expect(page).toHaveURL(/chains=show/);

    const before = await creditBalance(pool, workspaceId);
    await page.goto(`/leads/${leadId}`);
    await expect(page.getByText("KFC branch", { exact: true })).toBeVisible();
    const panel = outreach(page);
    await expect(panel.getByText(/This is a branch of KFC/)).toBeVisible();
    await panel.getByRole("button", { name: "Unlock at no cost" }).click();
    await expect(panel.getByRole("button", { name: "Unlock at no cost" })).toBeHidden();
    expect(await creditBalance(pool, workspaceId)).toBe(before);
    const { rows } = await pool.query(`select count(*)::int n from credit_ledger where lead_id = $1`, [leadId]);
    expect(rows[0].n).toBe(0);
    await expect(page.getByText("Unlocked at no cost: a chain or franchise branch")).toBeVisible();
  } finally {
    await pool.query(`delete from leads where id = $1`, [leadId]);
    await pool.query(`delete from businesses where id = $1`, [businessId]);
    await pool.end();
  }
});
