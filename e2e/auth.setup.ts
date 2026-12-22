import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { test as setup } from "@playwright/test";
import { E2E_EMAIL_DOMAIN, createTestAuth } from "./support/test-auth";

export const STORAGE_STATE = "e2e/.auth/user.json";

/**
 * Creates a fresh, onboarded test user and saves a signed in browser state.
 * The app provisions the user's workspace on first visit.
 */
setup("create signed in user", async () => {
  const { auth, pool } = createTestAuth();
  try {
    const ctx = await auth.$context;
    const user = ctx.test.createUser({
      email: `e2e-${Date.now()}@${E2E_EMAIL_DOMAIN}`,
      name: "Erin Tester",
      emailVerified: true,
      onboardingCompletedAt: new Date(),
    });
    await ctx.test.saveUser(user);
    const cookies = await ctx.test.getCookies({ userId: user.id, domain: "localhost" });

    mkdirSync(dirname(STORAGE_STATE), { recursive: true });
    writeFileSync(
      STORAGE_STATE,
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
  } finally {
    await pool.end();
  }
});
