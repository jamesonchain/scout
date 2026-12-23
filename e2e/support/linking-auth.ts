/**
 * In-process Better Auth for the account linking tests. It runs Scout's own
 * linking policy, GitHub provider options and last sign in method guard on
 * the local test database, with GitHub replaced by a fake: no request leaves
 * the machine. Never imported by app code.
 */
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { testUtils } from "better-auth/plugins";
import { drizzle } from "drizzle-orm/node-postgres";
import { accounts } from "../../src/db/schema/accounts";
import { sessions } from "../../src/db/schema/sessions";
import { users } from "../../src/db/schema/users";
import { verifications } from "../../src/db/schema/verifications";
import { githubProviderOptions, type GitHubEmail } from "../../src/lib/sign-in/github";
import { ACCOUNT_LINKING, lastSignInMethodGuard } from "../../src/lib/sign-in/linking";
import { E2E_EMAIL_DOMAIN } from "./test-auth";

/** Not a real host: requests are handed straight to the auth handler. */
export const LINKING_BASE = "http://linking.scout.test";

export type FakeGitHubUser = { id: number; login: string; emails: GitHubEmail[] };

/**
 * A stand-in for github.com and api.github.com. Each sign in uses a fresh
 * code; the code doubles as the access token that names the user.
 */
export class FakeGitHub {
  private users = new Map<string, FakeGitHubUser>();

  /** Registers who signs in with the returned code. */
  code(user: FakeGitHubUser): string {
    const code = `code-${randomUUID()}`;
    this.users.set(code, user);
    return code;
  }

  fetch: typeof fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.href === "https://github.com/login/oauth/access_token") {
      const code = new URLSearchParams(String(init?.body)).get("code") ?? "";
      if (!this.users.has(code)) return Response.json({ error: "bad_verification_code" });
      return Response.json({ access_token: code, token_type: "bearer", scope: "user:email" });
    }
    const token = new Headers(init?.headers).get("authorization")?.replace(/^Bearer /, "") ?? "";
    const user = this.users.get(token);
    if (!user) return new Response("Unauthorized", { status: 401 });
    if (url.href === "https://api.github.com/user") {
      return Response.json({ id: user.id, login: user.login, name: null, avatar_url: "" });
    }
    if (url.href === "https://api.github.com/user/emails") return Response.json(user.emails);
    throw new Error(`Unexpected request to ${url.href}`);
  };
}

export function createLinkingAuth(github: FakeGitHub, options: { emailLink: boolean }) {
  // Tests only ever touch the local test database, never DATABASE_URL (Neon).
  const pool = new Pool({ connectionString: process.env.DATABASE_URL_TEST });
  const db = drizzle({ client: pool, casing: "snake_case" });
  const auth = betterAuth({
    baseURL: LINKING_BASE,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [LINKING_BASE],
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
    account: { accountLinking: ACCOUNT_LINKING },
    socialProviders: {
      google: { clientId: "test-google", clientSecret: "test-google-secret" },
      github: githubProviderOptions({
        clientId: "test-github",
        clientSecret: "test-github-secret",
        fetchImpl: github.fetch,
      }),
    },
    plugins: [lastSignInMethodGuard(options), testUtils()],
  });
  return { auth, pool };
}

/** A unique address on the e2e domain, removed by the spec's cleanup. */
export function linkingEmail(label: string) {
  return `link-${label}-${randomUUID().slice(0, 8)}@${E2E_EMAIL_DOMAIN}`;
}

type LinkingAuth = ReturnType<typeof createLinkingAuth>["auth"];

function cookieHeader(setCookies: string[]) {
  return setCookies.map((c) => c.split(";")[0]).join("; ");
}

/**
 * Starts a GitHub sign in (or, with a session cookie and `link`, a connect
 * from Settings), then completes the callback with `code`. Returns where the
 * user would land and the `?error=` code, if any.
 */
export async function completeGitHub(
  auth: LinkingAuth,
  code: string,
  options: { sessionCookie?: string; link?: boolean } = {},
) {
  const path = options.link ? "/api/auth/link-social" : "/api/auth/sign-in/social";
  const start = await auth.handler(
    new Request(`${LINKING_BASE}${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: LINKING_BASE,
        ...(options.sessionCookie ? { cookie: options.sessionCookie } : {}),
      },
      body: JSON.stringify({ provider: "github", callbackURL: "/overview", errorCallbackURL: "/login" }),
    }),
  );
  if (!start.ok) throw new Error(`Starting GitHub sign in failed: ${start.status} ${await start.text()}`);
  const { url } = (await start.json()) as { url: string };
  const authorizeUrl = new URL(url);
  const cookies = [cookieHeader(start.headers.getSetCookie()), options.sessionCookie].filter(Boolean).join("; ");

  const callback = await auth.handler(
    new Request(
      `${LINKING_BASE}/api/auth/callback/github?code=${code}&state=${authorizeUrl.searchParams.get("state")}`,
      { headers: { cookie: cookies } },
    ),
  );
  const location = new URL(callback.headers.get("location") ?? "/", LINKING_BASE);
  return {
    scope: authorizeUrl.searchParams.get("scope"),
    location: location.pathname,
    error: location.searchParams.get("error"),
  };
}
