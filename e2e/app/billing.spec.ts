import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { creditBalance, webhookEvent, workspaceBilling } from "../support/seed-billing";
import { workspaceIdFor } from "../support/seed-searches";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";
import { orderData, sendPolarWebhook, subscriptionData } from "../support/webhooks";

// Own user. Payments arrive as signed webhooks, exactly as Polar sends them,
// so no test ever reaches the payment provider.
const STATE = `e2e/.auth/billing-${process.pid}.json`;

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

let workspaceId = "";
const starterOrderId = `e2e_order_${randomUUID()}`;
const subscriptionId = `e2e_sub_${randomUUID()}`;

test.beforeAll(async ({ browser }) => {
  const user = await createSignedInState(STATE, "billing");
  const context = await browser.newContext({ storageState: STATE });
  await (await context.newPage()).goto("/overview");
  await context.close();
  workspaceId = await withPool((pool) => workspaceIdFor(pool, user.id));
});

async function withPool<T>(fn: (pool: import("pg").Pool) => Promise<T>): Promise<T> {
  const { pool } = createTestAuth();
  try {
    return await fn(pool);
  } finally {
    await pool.end();
  }
}

const balance = () => withPool((pool) => creditBalance(pool, workspaceId));
const billing = () => withPool((pool) => workspaceBilling(pool, workspaceId));

test("a new workspace is on the free trial with no payments", async ({ page }) => {
  await page.goto("/settings/billing");
  await expect(page.getByText("You are on the free trial.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "No payments yet" })).toBeVisible();
  await expect(page.getByRole("link", { name: "See plans" })).toBeVisible();
  await expect(page.getByRole("listitem", { name: "Pro plan" })).toContainText("$49");
  await page.getByRole("radio", { name: "Yearly" }).click();
  await expect(page.getByRole("listitem", { name: "Pro plan" })).toContainText("$390");
  await expect(page.getByRole("listitem", { name: "Pro plan" })).toContainText("Save $198 a year");
});

test("rejects webhooks that Polar did not sign", async ({ request }) => {
  const id = `msg_${randomUUID()}`;
  const forged = `whsec_${Buffer.from("not-the-secret").toString("base64")}`;
  const response = await sendPolarWebhook(request, "order.paid", orderData({ workspaceId, plan: "agency" }), {
    id,
    secret: forged,
  });
  expect(response.status()).toBe(403);
  expect(await withPool((pool) => webhookEvent(pool, id))).toBeNull();
  expect(await balance()).toBe(5);
});

test("a provider's return to /app/billing opens the billing page with its checkout id", async ({ page }) => {
  await page.goto("/app/billing?checkout_id=ch_e2e_return&order_id=ord_x");
  await expect(page).toHaveURL(/\/settings\/billing\?checkout_id=ch_e2e_return&order_id=ord_x$/);
  await expect(page.getByRole("heading", { name: "Billing", level: 1 }).or(page.getByRole("heading", { name: "Settings", level: 1 }))).toBeVisible();
});

test("the Creem webhook stays closed while Polar runs billing", async ({ request }) => {
  const response = await request.post("/api/webhooks/creem", { data: { id: "evt_x", eventType: "checkout.completed", object: {} } });
  expect(response.status()).toBe(503);
});

test("the stand by Lemon Squeezy webhook stays closed while Polar runs billing", async ({ request }) => {
  const response = await request.post("/api/webhooks/lemonsqueezy", { data: { meta: { event_name: "order_created" } } });
  expect(response.status()).toBe(503);
  expect(await balance()).toBe(5);
});

test("a paid order grants its credits once, even when Polar retries", async ({ request, page }) => {
  const id = `msg_${randomUUID()}`;
  const data = orderData({ workspaceId, plan: "starter", orderId: starterOrderId });
  expect((await sendPolarWebhook(request, "order.paid", data, { id })).status()).toBe(202);
  const retry = await sendPolarWebhook(request, "order.paid", data, { id });
  expect(retry.status()).toBe(200);
  expect(await retry.json()).toMatchObject({ duplicate: true });
  // A second delivery of the same order under a new id still grants nothing more.
  expect((await sendPolarWebhook(request, "order.paid", data)).status()).toBe(202);

  expect(await balance()).toBe(105);
  expect((await billing()).planId).toBe("starter");
  expect(await withPool((pool) => webhookEvent(pool, id))).toEqual({ status: "processed", attempts: 2 });

  await page.goto("/settings/billing");
  await expect(page.getByRole("paragraph").filter({ hasText: /^Starter$/ })).toBeVisible();
  const history = page.getByRole("table");
  await expect(history.getByRole("row")).toHaveCount(2);
  await expect(history).toContainText("$29");
  await expect(history).toContainText("Paid");
  await expect(page.getByRole("meter", { name: "Lead credits" })).toHaveAttribute("aria-valuenow", "105");
});

test("a refund takes the credits back and ends the plan", async ({ request, page }) => {
  const data = orderData({ workspaceId, plan: "starter", orderId: starterOrderId, refundedCents: 2900 });
  expect((await sendPolarWebhook(request, "order.refunded", data)).status()).toBe(202);
  expect(await balance()).toBe(5);
  expect((await billing()).planId).toBeNull();

  await page.goto("/settings/billing");
  await expect(page.getByRole("table")).toContainText("Refunded");
  await expect(page.getByText("You are on the free trial.")).toBeVisible();
});

test("the checkout return page waits for the payment, then welcomes the buyer", async ({ request, page }) => {
  const orderId = `e2e_order_${randomUUID()}`;
  await page.goto(`/settings/billing?checkout_id=e2e_chk_${orderId}`);
  await expect(page.getByRole("status").filter({ hasText: "Adding your leads" })).toBeVisible();

  await sendPolarWebhook(request, "order.paid", orderData({ workspaceId, plan: "topup", orderId }));
  // Once the payment is recorded, the buyer is welcomed to what they bought.
  const welcome = page.getByRole("dialog", { name: "100 more leads are ready" });
  await expect(welcome).toBeVisible();
  await expect(welcome.getByRole("list", { name: "What's included" })).toContainText("100 lead credits added");
  await expect(welcome.getByRole("link", { name: "Start a search" })).toHaveAttribute("href", "/searches/new");
  await welcome.getByRole("button", { name: "Close" }).click();
  await expect(welcome).toBeHidden();
  await expect(page).toHaveURL(/\/settings\/billing$/);
  await expect(page.getByRole("meter", { name: "Lead credits" })).toHaveAttribute("aria-valuenow", "105");
});

test("pro turns on white label until the subscription ends", async ({ request, page }) => {
  const sub = { workspaceId, subscriptionId, plan: "pro_monthly" as const };
  await sendPolarWebhook(request, "subscription.created", subscriptionData({ ...sub, status: "incomplete" }));
  expect((await billing()).planId).toBeNull();
  await sendPolarWebhook(request, "order.paid", orderData({ workspaceId, plan: "pro_monthly", subscriptionId }));
  await sendPolarWebhook(request, "subscription.active", subscriptionData({ ...sub, status: "active" }));
  expect(await billing()).toMatchObject({ planId: "pro_monthly", subscriptionStatus: "active" });
  expect(await balance()).toBe(505);

  await page.goto("/settings/billing");
  await expect(page.getByText(/^Renews on /)).toBeVisible();
  await expect(page.getByRole("button", { name: "Manage subscription" })).toBeVisible();

  await page.goto("/settings/branding");
  const section = page.getByRole("region", { name: "White label" });
  const whiteLabel = section.getByRole("checkbox", { name: /Remove Scout branding/ });
  await expect(whiteLabel).toBeEnabled();
  await section.getByLabel("Agency color").fill("#1D4ED8");
  await whiteLabel.check();
  await section.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("White label is on.")).toBeVisible();
  await expect.poll(async () => (await billing()).whiteLabel).toBe(true);

  await sendPolarWebhook(request, "subscription.canceled", subscriptionData({ ...sub, status: "active", cancelAtPeriodEnd: true }));
  await page.goto("/settings/billing");
  await expect(page.getByText(/It will not renew\./)).toBeVisible();
  expect((await billing()).planId).toBe("pro_monthly");

  await sendPolarWebhook(request, "subscription.revoked", subscriptionData({ ...sub, status: "canceled" }));
  expect((await billing()).planId).toBeNull();
  await page.goto("/settings/branding");
  await expect(page.getByRole("checkbox", { name: /Remove Scout branding/ })).toBeDisabled();
});

test("a lost chargeback is recorded and takes back unspent credits", async ({ request, page }) => {
  const orderId = `e2e_order_${randomUUID()}`;
  await sendPolarWebhook(request, "order.paid", orderData({ workspaceId, plan: "topup", orderId }));
  const before = await balance();
  await sendPolarWebhook(request, "dispute.created", { order_id: orderId, status: "needs_response", amount: 1900 });
  await page.goto("/settings/billing");
  await expect(page.getByRole("row").filter({ hasText: "Disputed" })).toBeVisible();

  await sendPolarWebhook(request, "dispute.updated", { order_id: orderId, status: "lost", amount: 1900 });
  expect(await balance()).toBe(before - 100);
  await page.reload();
  await expect(page.getByRole("row").filter({ hasText: "Charged back" })).toBeVisible();
});
