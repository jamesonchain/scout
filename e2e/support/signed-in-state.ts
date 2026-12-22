import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { E2E_EMAIL_DOMAIN, createTestAuth } from "./test-auth";

/**
 * Creates a fresh, onboarded test user and writes a signed in Playwright
 * storage state to `path`. The app provisions the workspace on first visit.
 * Teardown deletes every user on the e2e domain, so callers need no cleanup.
 */
export async function createSignedInState(path: string, label = "user") {
  const { auth, pool } = createTestAuth();
  try {
    const ctx = await auth.$context;
    const user = ctx.test.createUser({
      email: `e2e-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@${E2E_EMAIL_DOMAIN}`,
      name: "Erin Tester",
      emailVerified: true,
      onboardingCompletedAt: new Date(),
    });
    await ctx.test.saveUser(user);
    const cookies = await ctx.test.getCookies({ userId: user.id, domain: "localhost" });

    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(
      path,
      JSON.stringify({
        cookies: cookies.map((c) => ({
          name: c.name,
          value: c.value,
          domain: "localhost",
          path: c.path,
          expires: c.expires ?? -1,
          httpOnly: c.httpOnly ?? true,
          secure: false,
          sameSite: c.sameSite ?? "Lax",
        })),
        origins: [],
      }),
    );
    return user;
  } finally {
    await pool.end();
  }
}
