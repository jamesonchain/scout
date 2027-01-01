import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { TOUR_COOKIE } from "../../src/lib/tour";
import { E2E_EMAIL_DOMAIN, createTestAuth } from "./test-auth";

/** Removes a leftover user with this email, with its workspaces and orders, from a run that did not tear down. */
async function removeUser(pool: import("pg").Pool, email: string) {
  const owned = `select w.id from workspaces w join users u on u.id = w.owner_id where u.email = $1`;
  await pool.query(`delete from orders where workspace_id in (${owned})`, [email]);
  await pool.query(`delete from workspaces where owner_id in (select id from users where email = $1)`, [email]);
  await pool.query(`delete from users where email = $1`, [email]);
  await pool.query(`delete from trial_claims where normalized_email = $1`, [email]);
}

/**
 * Creates a fresh, onboarded test user and writes a signed in Playwright
 * storage state to `path`. The app provisions the workspace on first visit.
 * Teardown deletes every user on the e2e domain, so callers need no cleanup.
 * Pass `email` for a fixed address, such as the test admin.
 */
export async function createSignedInState(path: string, label = "user", email?: string) {
  return createAuthState(path, label, email, true);
}

/** Creates a fresh signed-in user who still needs to complete onboarding. */
export async function createNotOnboardedState(path: string, label = "user", email?: string) {
  return createAuthState(path, label, email, false);
}

async function createAuthState(path: string, label: string, email: string | undefined, onboarded: boolean) {
  const { auth, pool } = createTestAuth();
  try {
    if (email) await removeUser(pool, email);
    const ctx = await auth.$context;
    const user = ctx.test.createUser({
      email: email ?? `e2e-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@${E2E_EMAIL_DOMAIN}`,
      name: "Erin Tester",
      emailVerified: true,
      onboardingCompletedAt: onboarded ? new Date() : undefined,
    });
    await ctx.test.saveUser(user);
    const cookies = await ctx.test.getCookies({ userId: user.id, domain: "localhost" });

    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(
      path,
      JSON.stringify({
        cookies: [
          ...cookies.map((c) => ({
            name: c.name,
            value: c.value,
            domain: "localhost",
            path: c.path,
            expires: c.expires ?? -1,
            httpOnly: c.httpOnly ?? true,
            secure: false,
            sameSite: c.sameSite ?? "Lax",
          })),
          // Tests start with the first run tour done, so its dialog never covers the page; tour.spec.ts clears it.
          { name: TOUR_COOKIE, value: "done", domain: "localhost", path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" },
        ],
        origins: [],
      }),
    );
    return user;
  } finally {
    await pool.end();
  }
}
