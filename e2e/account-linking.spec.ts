import { randomInt } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  FakeGitHub,
  completeGitHub,
  createLinkingAuth,
  linkingEmail,
  type FakeGitHubUser,
} from "./support/linking-auth";

/**
 * Account linking runs in process against the local test database: the
 * GitHub side is faked, so these never reach the network. No browser is
 * needed, so they run once, in the desktop project.
 */
test.skip(({ isMobile }) => isMobile, "Runs once, without a browser.");

const github = new FakeGitHub();
const realFetch = globalThis.fetch;
type Linking = ReturnType<typeof createLinkingAuth>;
// Made per group of tests: Playwright may run a file's hooks more than once in one worker.
let auth: Linking["auth"];
let pool: Linking["pool"];
let strict: Linking;
let created: string[] = [];

test.beforeAll(() => {
  ({ auth, pool } = createLinkingAuth(github, { emailLink: true }));
  strict = createLinkingAuth(github, { emailLink: false });
  created = [];
  // Better Auth swaps the code for a token with the global fetch.
  globalThis.fetch = (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    return url.startsWith("https://github.com/") ? github.fetch(input, init) : realFetch(input, init);
  };
});

test.afterAll(async () => {
  globalThis.fetch = realFetch;
  if (created.length) await pool.query("delete from users where email = any($1)", [created]);
  await pool.end();
  await strict.pool.end();
});

// Random, so parallel workers and earlier runs never share a GitHub account.
function gitHubUser(emails: FakeGitHubUser["emails"]): FakeGitHubUser {
  const id = randomInt(1, 2 ** 47);
  return { id, login: `octo${id}`, emails };
}

async function seedUser(email: string, emailVerified = true) {
  created.push(email);
  const ctx = await auth.$context;
  return ctx.test.saveUser(ctx.test.createUser({ email, name: "Linking Tester", emailVerified }));
}

/** What is stored for an email: its user and the providers linked to it. */
async function providersOf(email: string) {
  const { rows } = await pool.query<{ id: string; email_verified: boolean; providers: string[] }>(
    `select u.id, u.email_verified,
            coalesce(array_agg(a.provider_id order by a.provider_id) filter (where a.id is not null), '{}') as providers
       from users u left join accounts a on a.user_id = u.id
      where u.email = $1
      group by u.id`,
    [email],
  );
  const row = rows[0];
  return {
    user: row ? { id: row.id, emailVerified: row.email_verified } : null,
    providers: row?.providers ?? [],
  };
}

async function usersWithEmail(email: string) {
  const { rows } = await pool.query<{ n: number }>("select count(*)::int as n from users where email = $1", [email]);
  return rows[0].n;
}

test.describe("signing in with GitHub", () => {
  test("asks GitHub for the user:email scope only", async () => {
    const email = linkingEmail("scope");
    created.push(email);
    const result = await completeGitHub(auth, github.code(gitHubUser([{ email, primary: true, verified: true }])));
    expect(result.scope).toBe("user:email");
  });

  test("links to an existing email link account instead of making a second one", async () => {
    const email = linkingEmail("magic");
    const existing = await seedUser(email);

    const result = await completeGitHub(auth, github.code(gitHubUser([{ email, primary: true, verified: true }])));

    expect(result.error).toBeNull();
    expect(result.location).toBe("/overview");
    expect(await usersWithEmail(email)).toBe(1);
    const { user, providers } = await providersOf(email);
    expect(user?.id).toBe(existing.id);
    expect(providers).toEqual(["github"]);
  });

  test("links to an existing Google account", async () => {
    const email = linkingEmail("google");
    const existing = await seedUser(email);
    const ctx = await auth.$context;
    await ctx.internalAdapter.createAccount({ userId: existing.id, providerId: "google", accountId: `g-${existing.id}` });

    const result = await completeGitHub(auth, github.code(gitHubUser([{ email, primary: true, verified: true }])));

    expect(result.error).toBeNull();
    expect(await usersWithEmail(email)).toBe(1);
    expect((await providersOf(email)).providers).toEqual(["github", "google"]);
  });

  test("matches on the primary email even when GitHub lists others first", async () => {
    const email = linkingEmail("primary");
    const existing = await seedUser(email);
    const other = linkingEmail("secondary");

    const result = await completeGitHub(
      auth,
      github.code(
        gitHubUser([
          { email: other, primary: false, verified: true },
          { email, primary: true, verified: true },
        ]),
      ),
    );

    expect(result.error).toBeNull();
    expect((await providersOf(email)).user?.id).toBe(existing.id);
    expect(await usersWithEmail(other)).toBe(0);
  });

  test("refuses a GitHub account whose primary email is not verified", async () => {
    const email = linkingEmail("unverified-primary");
    await seedUser(email);

    const result = await completeGitHub(
      auth,
      github.code(
        gitHubUser([
          { email, primary: true, verified: false },
          { email: linkingEmail("verified-other"), primary: false, verified: true },
        ]),
      ),
    );

    expect(result.error).toBe("email_not_found");
    expect((await providersOf(email)).providers).toEqual([]);
  });

  test("does not link to an account whose own email was never verified", async () => {
    const email = linkingEmail("unverified-local");
    await seedUser(email, false);

    const result = await completeGitHub(auth, github.code(gitHubUser([{ email, primary: true, verified: true }])));

    expect(result.error).toBe("account_not_linked");
    expect((await providersOf(email)).providers).toEqual([]);
    expect(await usersWithEmail(email)).toBe(1);
  });

  test("creates a verified account for a new email", async () => {
    const email = linkingEmail("new");
    created.push(email);

    const result = await completeGitHub(auth, github.code(gitHubUser([{ email, primary: true, verified: true }])));

    expect(result.error).toBeNull();
    const { user, providers } = await providersOf(email);
    expect(user?.emailVerified).toBe(true);
    expect(providers).toEqual(["github"]);
  });

  test("signs a returning GitHub user into the same account", async () => {
    const email = linkingEmail("returning");
    created.push(email);
    const octocat = gitHubUser([{ email, primary: true, verified: true }]);

    await completeGitHub(auth, github.code(octocat));
    const first = await providersOf(email);
    const again = await completeGitHub(auth, github.code(octocat));

    expect(again.error).toBeNull();
    const second = await providersOf(email);
    expect(second.user?.id).toBe(first.user?.id);
    expect(second.providers).toEqual(["github"]);
  });
});

test.describe("connecting GitHub from settings", () => {
  test("connects a GitHub account under a different email", async () => {
    const email = linkingEmail("connect");
    const existing = await seedUser(email);
    const ctx = await auth.$context;
    const { headers } = await ctx.test.login({ userId: existing.id });

    const result = await completeGitHub(
      auth,
      github.code(gitHubUser([{ email: linkingEmail("work-github"), primary: true, verified: true }])),
      { link: true, sessionCookie: headers.get("cookie") ?? "" },
    );

    expect(result.error).toBeNull();
    expect((await providersOf(email)).providers).toEqual(["github"]);
  });

  test("refuses a GitHub account already connected to someone else", async () => {
    const ownerEmail = linkingEmail("owner");
    created.push(ownerEmail);
    const octocat = gitHubUser([{ email: ownerEmail, primary: true, verified: true }]);
    await completeGitHub(auth, github.code(octocat));

    const email = linkingEmail("other");
    const other = await seedUser(email);
    const ctx = await auth.$context;
    const { headers } = await ctx.test.login({ userId: other.id });
    const result = await completeGitHub(auth, github.code(octocat), {
      link: true,
      sessionCookie: headers.get("cookie") ?? "",
    });

    expect(result.error).toBe("account_already_linked_to_different_user");
    expect((await providersOf(email)).providers).toEqual([]);
  });
});

test.describe("disconnecting a sign in method", () => {
  async function signedInWith(instance: Linking["auth"], providerIds: string[]) {
    const email = linkingEmail("unlink");
    const user = await seedUser(email);
    const ctx = await instance.$context;
    for (const providerId of providerIds) {
      await ctx.internalAdapter.createAccount({ userId: user.id, providerId, accountId: `${providerId}-${user.id}` });
    }
    const { headers } = await ctx.test.login({ userId: user.id });
    const rows = await ctx.internalAdapter.findAccounts(user.id);
    const accountId = (providerId: string) => rows.find((r) => r.providerId === providerId)!.id;
    return { email, headers, accountId };
  }

  test("disconnects GitHub when the email link remains", async () => {
    const { email, headers, accountId } = await signedInWith(auth, ["github"]);
    await auth.api.unlinkAccount({ body: { accountId: accountId("github") }, headers });
    expect((await providersOf(email)).providers).toEqual([]);
  });

  test("disconnects GitHub when Google remains", async () => {
    const { email, headers, accountId } = await signedInWith(strict.auth, ["github", "google"]);
    await strict.auth.api.unlinkAccount({ body: { accountId: accountId("github") }, headers });
    expect((await providersOf(email)).providers).toEqual(["google"]);
  });

  test("never removes the last way in", async () => {
    const { email, headers, accountId } = await signedInWith(strict.auth, ["github"]);
    await expect(
      strict.auth.api.unlinkAccount({ body: { accountId: accountId("github") }, headers }),
    ).rejects.toMatchObject({ body: { code: "LAST_SIGN_IN_METHOD" } });
    expect((await providersOf(email)).providers).toEqual(["github"]);
  });
});
