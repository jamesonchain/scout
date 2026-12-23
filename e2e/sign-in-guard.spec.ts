import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
// Also loads .env.local, for the app URL.
import { E2E_EMAIL_DOMAIN } from "./support/test-auth";

/**
 * The sign-in guard runs inside Better Auth. Each test uses its own client IP
 * so the per-IP limit of one test never blocks another, and `.test` inboxes,
 * which never receive real email. Better Auth only accepts requests whose
 * Origin is the configured app URL, which a real browser on the site sends.
 */
const appOrigin = process.env.BETTER_AUTH_URL!;

function signIn(email: string, ip: string, baseURL: string) {
  return fetch(`${baseURL}/api/auth/sign-in/magic-link`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: appOrigin, "x-forwarded-for": ip },
    body: JSON.stringify({ email, callbackURL: "/overview" }),
  });
}

function uniqueIp() {
  const bytes = randomUUID().replace(/-/g, "").slice(0, 6).match(/../g)!.map((h) => parseInt(h, 16));
  return `10.${bytes.join(".")}`;
}

test("refuses a throwaway inbox", async ({ baseURL }) => {
  const res = await signIn("someone@mailinator.com", uniqueIp(), baseURL!);
  expect(res.status).toBe(400);
  expect(await res.json()).toMatchObject({ code: "DISPOSABLE_EMAIL" });
});

test("limits magic links to the same inbox", async ({ baseURL }) => {
  const email = `guard-${randomUUID().slice(0, 8)}@${E2E_EMAIL_DOMAIN}`;
  const ip = uniqueIp();
  for (let i = 0; i < 3; i++) {
    expect((await signIn(email, ip, baseURL!)).status).toBe(200);
  }
  // The same inbox in different spelling still counts against the limit.
  const res = await signIn(email.toUpperCase(), ip, baseURL!);
  expect(res.status).toBe(429);
});

test("limits sign in attempts from one address", async ({ baseURL }) => {
  const ip = uniqueIp();
  for (let i = 0; i < 10; i++) {
    const res = await signIn(`ip-${i}-${randomUUID().slice(0, 6)}@${E2E_EMAIL_DOMAIN}`, ip, baseURL!);
    expect(res.status).toBe(200);
  }
  const res = await signIn(`ip-last-${randomUUID().slice(0, 6)}@${E2E_EMAIL_DOMAIN}`, ip, baseURL!);
  expect(res.status).toBe(429);
});

test("the login form explains a refused throwaway inbox", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": uniqueIp() });
  await page.goto("/login");
  await page.getByLabel("Work email").fill("someone@mailinator.com");
  await page.getByRole("button", { name: "Continue with email" }).click();
  await expect(page.locator("#login-error")).toContainText("work or personal email");
});
