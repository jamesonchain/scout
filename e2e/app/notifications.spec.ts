import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { setPlan } from "../support/seed-pipeline";
import { reportViewCount, seedReport } from "../support/seed-reports";
import { seedCompletedSearchWithLeads, workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";
import { orderData, sendPolarWebhook } from "../support/webhooks";

// Own users. Each event is caused the way it happens for real (a scan, a
// prospect opening a report, a signed payment webhook, a teammate's move,
// a client accepting) and must reach the bell. Scans run on the offline
// e2e server's recordings, so nothing here is paid for.
const OWNER = `e2e/.auth/notifications-${process.pid}.json`;
const TEAMMATE = `e2e/.auth/notifications-mate-${process.pid}.json`;
const SCANNED = "Crust & Crumb Bakery";

test.describe.configure({ mode: "serial", timeout: 90_000 });
test.skip(({ isMobile }) => isMobile, "the bell and settings are covered on desktop; layout is covered elsewhere");
test.use({ storageState: OWNER });

let ownerId = "";
let workspaceId = "";
let searchId = "";
let leadIds: string[] = [];

async function withPool<T>(fn: (pool: import("pg").Pool) => Promise<T>): Promise<T> {
  const { pool } = createTestAuth();
  try {
    return await fn(pool);
  } finally {
    await pool.end();
  }
}

test.beforeAll(async ({ browser }) => {
  const owner = await createSignedInState(OWNER, "notify");
  ownerId = owner.id;
  const context = await browser.newContext({ storageState: OWNER });
  await (await context.newPage()).goto("/overview");
  await context.close();
  await withPool(async (pool) => {
    workspaceId = await workspaceIdFor(pool, owner.id);
    ({ searchId, leadIds } = await seedCompletedSearchWithLeads(pool, workspaceId, owner.id));
  });
});

const bell = (page: Page) => page.getByTestId("notification-bell");
const inbox = (page: Page) => page.getByRole("list", { name: "Latest notifications" });

/** Reloads until the bell lists a notification with this title, then leaves the list open. */
async function expectNotification(page: Page, title: string | RegExp) {
  await expect(async () => {
    await page.goto("/overview");
    await bell(page).click();
    await expect(inbox(page).getByText(title)).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 45_000 });
}

/**
 * Clicks a row's scan button once the page is interactive and waits for the
 * lead to be unlocked. Seeded businesses sit on reserved .example domains,
 * which Scout refuses to scan, so the lead first gets an ordinary one; the
 * offline server answers every scan from recordings and never contacts it.
 */
async function scanFromSearch(page: Page, business: string, leadId: string) {
  await withPool(async (pool) => {
    const domain = `e2e-${randomUUID().slice(0, 12)}.com`;
    await pool.query(
      `update businesses set domain = $1, website = $2 where id = (select business_id from leads where id = $3)`,
      [domain, `https://${domain}`, leadId],
    );
  });
  await page.goto(`/searches/${searchId}`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("row").filter({ hasText: business }).getByRole("button", { name: "Scan website" }).click();
  await expect
    .poll(() =>
      withPool(async (pool) => {
        const { rows } = await pool.query(`select unlocked_at from leads where id = $1`, [leadId]);
        return rows[0]?.unlocked_at !== null;
      }),
    )
    .toBe(true);
}

async function rowsOfType(userId: string, type: string) {
  return withPool(async (pool) => {
    const { rows } = await pool.query<{ title: string; show_in_app: boolean }>(
      `select title, show_in_app from notifications where user_id = $1 and type = $2 order by created_at`,
      [userId, type],
    );
    return rows;
  });
}

test("a new account starts with an empty bell", async ({ page }) => {
  await page.goto("/overview");
  await expect(bell(page)).toHaveAccessibleName("Notifications");
  await bell(page).click();
  await expect(page.getByText("You’re all caught up")).toBeVisible();
  await expect(page.getByRole("link", { name: "Choose what you hear about" })).toBeVisible();
});

test("notification settings save each channel", async ({ page }) => {
  await page.goto("/settings/notifications");
  await expect(page.getByRole("heading", { name: "What you hear about" })).toBeVisible();
  const push = page.getByRole("switch", { name: "Reply logged: Push" });
  const email = page.getByRole("switch", { name: "Scan finished: Email" });
  await expect(push).toBeChecked();
  await expect(email).not.toBeChecked();

  await push.click();
  await email.click();
  await expect(push).not.toBeChecked();
  await expect
    .poll(() =>
      withPool(async (pool) => {
        const { rows } = await pool.query(
          `select type, in_app, push, email from notification_preferences where user_id = $1 order by type`,
          [ownerId],
        );
        return rows;
      }),
    )
    .toEqual([
      { type: "reply_logged", in_app: true, push: false, email: false },
      { type: "scan_finished", in_app: true, push: true, email: true },
    ]);

  await page.reload();
  await expect(page.getByRole("switch", { name: "Reply logged: Push" })).not.toBeChecked();
  await expect(page.getByRole("switch", { name: "Scan finished: Email" })).toBeChecked();
  // Put email back: test inboxes get no mail, but keep the defaults for what follows.
  await page.getByRole("switch", { name: "Scan finished: Email" }).click();
  await page.getByRole("switch", { name: "Reply logged: Push" }).click();
  await expect(page.getByRole("switch", { name: "Reply logged: Push" })).toBeChecked();
});

test("push asks for permission only from the button", async ({ page }) => {
  const asked: string[] = [];
  await page.exposeFunction("__recordPermissionRequest", () => asked.push("asked"));
  await page.addInitScript(() => {
    const original = Notification.requestPermission.bind(Notification);
    Notification.requestPermission = (...args) => {
      (window as unknown as { __recordPermissionRequest: () => void }).__recordPermissionRequest();
      return original(...args);
    };
  });
  await page.goto("/settings/notifications");
  await expect(page.getByRole("heading", { name: "Push notifications" })).toBeVisible();
  await expect(page.getByText("Add to Home Screen").first()).toBeVisible();
  await page.goto("/overview");
  await page.goto("/settings/notifications");
  expect(asked).toEqual([]);
});

test("a finished scan and low credits reach the bell", async ({ page }) => {
  // The trial's 5 credits less one: unlocking one lead leaves 3, the low mark.
  await withPool((pool) =>
    pool.query(
      `insert into credit_ledger (id, workspace_id, delta, reason, idempotency_key) values ($1, $2, -1, 'adjustment', $3)`,
      [`cl_e2e${Date.now()}`, workspaceId, `e2e-notify-${workspaceId}`],
    ),
  );
  await scanFromSearch(page, "Rose City Rolls", leadIds[1]);

  await expectNotification(page, "Scan finished: Rose City Rolls");
  await expect(inbox(page).getByText("3 lead credits left")).toBeVisible();
  await expect(bell(page)).toHaveAccessibleName("Notifications, 2 unread");

  await inbox(page).getByRole("link", { name: /Scan finished: Rose City Rolls/ }).click();
  await expect(page).toHaveURL(new RegExp(`/leads/${leadIds[1]}$`));
  await expect(bell(page)).toHaveAccessibleName("Notifications, 1 unread");
});

test("in-app off keeps a scan out of the bell, and low credits warn once a day", async ({ page }) => {
  await page.goto("/settings/notifications");
  await page.getByRole("switch", { name: "Scan finished: In app" }).click();
  await expect.poll(() =>
    withPool(async (pool) => {
      const { rows } = await pool.query(
        `select in_app from notification_preferences where user_id = $1 and type = 'scan_finished'`,
        [ownerId],
      );
      return rows[0]?.in_app;
    }),
  ).toBe(false);

  await scanFromSearch(page, "Hearth Loaf Co", leadIds[2]);
  await expect
    .poll(async () => (await rowsOfType(ownerId, "scan_finished")).map((row) => [row.title, row.show_in_app]), {
      timeout: 45_000,
    })
    .toEqual([
      ["Scan finished: Rose City Rolls", true],
      ["Scan finished: Hearth Loaf Co", false],
    ]);
  expect(await rowsOfType(ownerId, "credits_low")).toHaveLength(1);

  await page.goto("/overview");
  await bell(page).click();
  await expect(inbox(page).getByText("Scan finished: Hearth Loaf Co")).toHaveCount(0);

  await page.goto("/settings/notifications");
  await page.getByRole("switch", { name: "Scan finished: In app" }).click();
  await expect(page.getByRole("switch", { name: "Scan finished: In app" })).toBeChecked();
});

test("a prospect opening a report reaches the bell", async ({ page, browser }) => {
  const report = await withPool((pool) => seedReport(pool, { workspaceId, leadId: leadIds[0], userId: ownerId }));
  const prospect = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    await (await prospect.newPage()).goto(`/r/${report.slug}`);
    // The page reports the view once it has loaded.
    await expect.poll(() => withPool((pool) => reportViewCount(pool, report.reportId))).toBe(1);
  } finally {
    await prospect.close();
  }
  await expectNotification(page, `${SCANNED} opened your report`);
  await inbox(page).getByRole("link", { name: new RegExp(`${SCANNED} opened your report`) }).click();
  await expect(page).toHaveURL(new RegExp(`/leads/${leadIds[0]}$`));
});

test("a payment reaches the bell", async ({ page, request }) => {
  const response = await sendPolarWebhook(request, "order.paid", orderData({ workspaceId, plan: "starter" }));
  expect(response.ok()).toBe(true);
  await expectNotification(page, "Payment received: Starter");
  await expect(inbox(page).getByText("$29 paid. 100 lead credits added to your workspace.")).toBeVisible();
});

test("a teammate logging a reply reaches the rest of the team", async ({ page, browser }) => {
  await page.goto(`/leads/${leadIds[0]}`);
  await page.getByRole("button", { name: "Add to pipeline" }).click();
  await expect(page.getByText("Added to the pipeline")).toBeVisible();

  const mate = await createSignedInState(TEAMMATE, "notify-mate");
  await withPool(async (pool) => {
    await pool.query(`update users set name = 'Sam Teammate' where id = $1`, [mate.id]);
    await pool.query(
      `insert into members (id, workspace_id, user_id, email, role, status) values ($1, $2, $3, $4, 'member', 'active')`,
      [`mem_e2e${Date.now()}`, workspaceId, mate.id, mate.email],
    );
    await pool.query(`update users set last_workspace_id = $1 where id = $2`, [workspaceId, mate.id]);
  });

  const context = await browser.newContext({ storageState: TEAMMATE });
  try {
    const matePage = await context.newPage();
    await matePage.goto("/pipeline");
    await matePage.getByRole("button", { name: new RegExp(SCANNED) }).click();
    const sheet = matePage.getByRole("dialog");
    await sheet.getByRole("combobox", { name: "Stage" }).click();
    await matePage.getByRole("option", { name: "Replied" }).click();
    await expect.poll(async () => (await rowsOfType(ownerId, "reply_logged")).length).toBe(1);
  } finally {
    await context.close();
  }

  await expectNotification(page, `${SCANNED} replied`);
  await expect(inbox(page).getByText("Sam Teammate moved the deal to Replied.")).toBeVisible();
  // The teammate made the move, so they are not told about it.
  expect(await rowsOfType(mate.id, "reply_logged")).toEqual([]);
});

test("a client accepting a proposal reaches the bell", async ({ page, browser }) => {
  await withPool((pool) => setPlan(pool, workspaceId, "pro_monthly"));
  await page.goto("/pipeline");
  await page.getByRole("button", { name: new RegExp(SCANNED) }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Create proposal" }).click();
  await expect(page).toHaveURL(/\/proposals\/prop_/);
  await page.getByLabel("Item 1 price").fill("1,200");
  await page.getByRole("button", { name: "Send proposal" }).click();
  await expect(page.getByText(/Proposal sent\. The link is copied/)).toBeVisible();
  const slug = await withPool(async (pool) => {
    const { rows } = await pool.query<{ slug: string }>(
      `select slug from proposals where lead_id = $1 order by created_at desc limit 1`,
      [leadIds[0]],
    );
    return rows[0]!.slug;
  });

  const client = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    const view = await client.newPage();
    await view.goto(`/p/${slug}`);
    await view.getByLabel("Full name").fill("Pat Baker");
    await view.getByLabel("Email").fill("pat@crustandcrumb.test");
    await view.getByLabel(/I accept the scope/).check();
    await view.getByRole("button", { name: "Accept proposal" }).click();
    await expect(view.getByRole("region", { name: "Accepted" })).toContainText("Accepted by Pat Baker");
  } finally {
    await client.close();
  }

  await expectNotification(page, `${SCANNED} accepted your proposal`);
  await expect(inbox(page).getByText(/Pat Baker accepted \$1,200/)).toBeVisible();
});

test("mark all read clears the count and stays cleared", async ({ page }) => {
  await page.goto("/overview");
  await expect(bell(page)).toHaveAccessibleName(/Notifications, \d+ unread/);
  await bell(page).click();
  await page.getByRole("button", { name: "Mark all read" }).click();
  await expect(bell(page)).toHaveAccessibleName("Notifications");
  await expect(page.getByRole("button", { name: "Mark all read" })).toBeDisabled();
  // The bell clears at once; wait until the server has saved it before reloading.
  await expect(page.getByTestId("notification-inbox")).toHaveAttribute("aria-busy", "false");
  await page.reload();
  await expect(bell(page)).toHaveAccessibleName("Notifications");
});
