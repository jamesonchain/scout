/**
 * Test-only Better Auth instance with the testUtils plugin. It uses the
 * local test database (DATABASE_URL_TEST) that the e2e server also runs on,
 * and the app's secret and table mapping, so the session cookies it issues
 * are accepted by the running app. Never imported by app code.
 */
import * as nextEnvModule from "@next/env";
import { Pool } from "pg";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { testUtils } from "better-auth/plugins";
import { drizzle } from "drizzle-orm/node-postgres";
import { accounts } from "../../src/db/schema/accounts";
import { sessions } from "../../src/db/schema/sessions";
import { users } from "../../src/db/schema/users";
import { verifications } from "../../src/db/schema/verifications";

// @next/env is CommonJS: depending on the loader its API is on the module or on `default`.
const nextEnv = (nextEnvModule as typeof nextEnvModule & { default?: typeof nextEnvModule }).default ?? nextEnvModule;
nextEnv.loadEnvConfig(process.cwd());

export const E2E_EMAIL_DOMAIN = "e2e.scout.test";

export function createTestAuth() {
  // Tests only ever touch the local test database, never DATABASE_URL (Neon).
  const pool = new Pool({ connectionString: process.env.DATABASE_URL_TEST });
  const db = drizzle({ client: pool, casing: "snake_case" });
  const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    user: {
      additionalFields: {
        lastWorkspaceId: { type: "string", required: false, input: false },
        onboardingCompletedAt: { type: "date", required: false, input: false },
      },
    },
    plugins: [testUtils()],
  });
  return { auth, pool };
}
