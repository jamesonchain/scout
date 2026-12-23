import "server-only";
import * as Sentry from "@sentry/nextjs";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { captcha, magicLink } from "better-auth/plugins";
import { db } from "@/db";
import { accounts } from "@/db/schema/accounts";
import { sessions } from "@/db/schema/sessions";
import { users } from "@/db/schema/users";
import { verifications } from "@/db/schema/verifications";
import { env } from "@/env";
import { sendEmail } from "@/lib/email/send";
import { magicLinkEmail } from "@/lib/email/templates/magic-link";
import { githubProviderOptions } from "@/lib/sign-in/github";
import { ACCOUNT_LINKING, lastSignInMethodGuard } from "@/lib/sign-in/linking";
import { enabledProviders } from "@/lib/sign-in/providers";
import { turnstileOptions } from "@/lib/turnstile";
import { signInGuard } from "@/server/auth/sign-in-guard";
import { provisionWorkspaceForUser } from "@/server/workspaces/provision";

const MAGIC_LINK_MINUTES = 15;

// Every new account starts at magic link or social sign in (Google, GitHub,
// Apple); both need a Turnstile token when the keys are set.
const providers = enabledProviders(env);

const turnstile = turnstileOptions(env.TURNSTILE_SECRET_KEY, env.NEXT_PUBLIC_APP_URL);

export const auth = betterAuth({
  appName: "Scout",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  // Apple posts its callback from its own origin.
  trustedOrigins: [
    env.NEXT_PUBLIC_APP_URL,
    ...(providers.apple ? ["https://appleid.apple.com"] : []),
  ],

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

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // refresh daily
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },

  account: {
    // Verified emails join one account; see ACCOUNT_LINKING for the rules.
    accountLinking: ACCOUNT_LINKING,
  },

  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      prompt: "select_account",
    },
    // Only when both keys are set; the button hides otherwise.
    ...(providers.github && env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
      ? {
          github: githubProviderOptions({
            clientId: env.GITHUB_CLIENT_ID,
            clientSecret: env.GITHUB_CLIENT_SECRET,
          }),
        }
      : {}),
    // Off until AUTH_APPLE_ENABLED=true and both keys are set.
    ...(providers.apple && env.APPLE_CLIENT_ID && env.APPLE_CLIENT_SECRET
      ? { apple: { clientId: env.APPLE_CLIENT_ID, clientSecret: env.APPLE_CLIENT_SECRET } }
      : {}),
  },

  // Rate limits and throwaway inbox checks on sign in, shared by every server instance.
  // Sign in is limited by signInGuard in Postgres, shared by every server
  // instance. Better Auth's own limiter counts in memory per instance, so it
  // is turned off for those paths to keep one source of truth.
  rateLimit: {
    customRules: { "/sign-in/magic-link": false, "/sign-in/social": false },
  },
  hooks: { before: signInGuard },

  databaseHooks: {
    user: {
      create: {
        // Every user gets a workspace. If this fails, the app provisions one
        // lazily on first visit (see getCurrentWorkspace), so sign up never breaks.
        after: async (user) => {
          try {
            await provisionWorkspaceForUser(user);
          } catch (error) {
            Sentry.captureException(error, { tags: { area: "workspace_provision" } });
          }
        },
      },
    },
  },

  plugins: [
    magicLink({
      expiresIn: MAGIC_LINK_MINUTES * 60,
      storeToken: "hashed",
      sendMagicLink: async ({ email, url }) => {
        if (process.env.NODE_ENV !== "production") {
          console.info(`\n[auth] Magic link for ${email}:\n${url}\n`);
        }
        await sendEmail({
          to: email,
          tag: "magic_link",
          content: magicLinkEmail({ url, expiresInMinutes: MAGIC_LINK_MINUTES }),
        });
      },
    }),
    ...(turnstile ? [captcha(turnstile)] : []),
    // Email links are always on, so they count as a way in.
    lastSignInMethodGuard({ emailLink: true }),
    // Must stay last: lets server actions set auth cookies.
    nextCookies(),
  ],
});

export type AuthSession = typeof auth.$Infer.Session;
