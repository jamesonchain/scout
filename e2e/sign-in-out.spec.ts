import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { TOUR_COOKIE } from "../src/lib/tour";
import { magicLinkPath } from "./support/magic-link";
import { createSignedInState } from "./support/signed-in-state";
import { createTestAuth } from "./support/test-auth";

/**
 * Signing in with a magic link and signing out through /sign-out, which ends
 * the session on the server and answers with the login page in one response.
 */

test.skip(({ isMobile }) => isMobile, "the desktop run covers the flow; the phone menu is covered in mobile-drawer.spec.ts");

async function sessionCount(userId: string): Promise<number> {
  const { pool } = createTestAuth();
  try {
    const { rows } = await pool.query<{ n: number }>("select count(*)::int as n from sessions where user_id = $1", [userId]);
    return rows[0]?.n ?? 0;
  } finally {
    await pool.end();
  }
}

test("signs in with a magic link and signs out at once", async ({ page, context, baseURL }) => {
  // The first run tour would cover the page; tour.spec.ts covers it.
  await context.addCookies([{ name: TOUR_COOKIE, value: "done", url: baseURL! }]);
  // Its own address keeps clear of the per-IP sign-in limit.
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.78.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });
  const user = await createSignedInState(join(tmpdir(), `scout-sign-out-${Date.now()}.json`), "signout");
  const before = await sessionCount(user.id);

  await page.goto(await magicLinkPath(user.email, "/overview"));
  await expect(page).toHaveURL(/\/overview$/);
  await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
  expect(await sessionCount(user.id)).toBe(before + 1);

  await page.getByRole("link", { name: "Leads", exact: true }).first().click();
  await expect(page).toHaveURL(/\/leads/);

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Sign in to Scout" })).toBeVisible();

  // The session is gone on the server, and no auth cookie is left behind.
  expect(await sessionCount(user.id)).toBe(before);
  const left = (await context.cookies()).filter((c) => c.name.includes("better-auth"));
  expect(left).toEqual([]);

  await page.goto("/leads");
  await expect(page).toHaveURL(/\/login\?next=%2Fleads$/);
});

test("sign out refuses a post from another site", async ({ request }) => {
  const res = await request.post("/sign-out", { headers: { origin: "https://evil.example" }, maxRedirects: 0 });
  expect(res.status()).toBe(403);
});
