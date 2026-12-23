import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { accounts } from "../../src/db/schema/accounts";
import { sessions } from "../../src/db/schema/sessions";
import { users } from "../../src/db/schema/users";
import { verifications } from "../../src/db/schema/verifications";
// Loads .env.local, for the auth secret and the test database.
import "./test-auth";

/**
 * Creates a magic link for an inbox, the way the app does, and returns its
 * path. `.test` inboxes receive no email, so tests catch the link here
 * instead. Tokens are hashed the same way as in the app (src/lib/auth.ts),
 * so the app's own verify endpoint accepts them.
 */
export async function magicLinkPath(email: string, callbackURL = "/overview"): Promise<string> {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL_TEST });
  let link: string | null = null;
  try {
    const auth = betterAuth({
      baseURL: process.env.BETTER_AUTH_URL,
      secret: process.env.BETTER_AUTH_SECRET,
      database: drizzleAdapter(drizzle({ client: pool, casing: "snake_case" }), {
        provider: "pg",
        schema: { user: users, session: sessions, account: accounts, verification: verifications },
      }),
      plugins: [
        magicLink({
          storeToken: "hashed",
          sendMagicLink: async ({ url }) => {
            link = url;
          },
        }),
      ],
    });
    await auth.api.signInMagicLink({ body: { email, callbackURL }, headers: new Headers() });
  } finally {
    await pool.end();
  }
  if (!link) throw new Error(`No magic link was made for ${email}`);
  const url = new URL(link);
  return `${url.pathname}${url.search}`;
}
