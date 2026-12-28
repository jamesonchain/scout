import { z } from "zod";

/**
 * Environment variable validation.
 *
 * Empty strings (e.g. `FOO=` in .env.local) are treated as "not set",
 * so required variables left blank are reported as missing.
 */
const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const required = <T extends z.ZodType>(schema: T) =>
  z.preprocess(emptyToUndefined, schema);

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(emptyToUndefined, schema.optional());

const str = () => z.string().min(1);

const envSchema = z.object({
  // Required now
  DATABASE_URL: required(z.url()),
  BETTER_AUTH_SECRET: required(
    z.string().min(32, "must be at least 32 characters"),
  ),
  BETTER_AUTH_URL: required(z.url()),
  GOOGLE_CLIENT_ID: required(str()),
  GOOGLE_CLIENT_SECRET: required(str()),
  RESEND_API_KEY: required(str()),
  EMAIL_FROM: required(str()),
  NEXT_PUBLIC_APP_URL: required(z.url()),
  // Where people reach a human. Set explicitly: never derived from the app URL.
  SUPPORT_EMAIL: optional(z.email()),

  // Optional for now
  GITHUB_CLIENT_ID: optional(str()),
  GITHUB_CLIENT_SECRET: optional(str()),
  // Feature flag: Sign in with Apple stays off unless this is "true".
  AUTH_APPLE_ENABLED: optional(z.enum(["true", "false"])),
  APPLE_CLIENT_ID: optional(str()),
  APPLE_CLIENT_SECRET: optional(str()),
  CONTEXT_DEV_API_KEY: optional(str()),
  PAGESPEED_API_KEY: optional(str()),
  // Optional paid discovery source; used only when DISCOVERY_GOOGLE_PLACES is "true".
  GOOGLE_PLACES_API_KEY: optional(str()),
  // Feature flag: Google Places stays off unless this is "true".
  DISCOVERY_GOOGLE_PLACES: optional(z.enum(["true", "false"])),
  // Feature flag: AI writing (emails, messages, redesign copy) stays off unless this is "true".
  AI_ENABLED: optional(z.enum(["true", "false"])),
  AI_API_KEY: optional(str()),
  AI_MODEL: optional(str()),
  // Answers when AI_MODEL is rate limited or out of quota; defaults to gemma-4-31b-it.
  AI_FALLBACK_MODEL: optional(str()),
  INNGEST_EVENT_KEY: optional(str()),
  INNGEST_SIGNING_KEY: optional(str()),
  R2_ACCOUNT_ID: optional(str()),
  R2_ACCESS_KEY_ID: optional(str()),
  R2_SECRET_ACCESS_KEY: optional(str()),
  R2_BUCKET: optional(str()),
  R2_PUBLIC_URL: optional(z.url()),
  /** Which payment provider runs billing; Polar when unset. Lemon Squeezy is a stand by, not connected yet. */
  PAYMENTS_PROVIDER: optional(z.enum(["polar", "creem", "lemonsqueezy"])),
  CREEM_API_KEY: optional(str()),
  CREEM_WEBHOOK_SECRET: optional(str()),
  CREEM_PRODUCT_STARTER: optional(str()),
  CREEM_PRODUCT_PRO_MONTHLY: optional(str()),
  CREEM_PRODUCT_PRO_YEARLY: optional(str()),
  CREEM_PRODUCT_AGENCY: optional(str()),
  CREEM_PRODUCT_TOPUP: optional(str()),
  /** Creem discount code for Starter's Hackmas launch price ($29 to $19 until 20 Jan 2027). The offer shows only when it is set. */
  CREEM_LAUNCH_DISCOUNT_CODE: optional(str()),
  POLAR_ACCESS_TOKEN: optional(str()),
  POLAR_WEBHOOK_SECRET: optional(str()),
  POLAR_SERVER: optional(z.enum(["sandbox", "production"])),
  POLAR_PRODUCT_STARTER: optional(str()),
  POLAR_PRODUCT_PRO_MONTHLY: optional(str()),
  POLAR_PRODUCT_PRO_YEARLY: optional(str()),
  POLAR_PRODUCT_AGENCY: optional(str()),
  POLAR_PRODUCT_TOPUP: optional(str()),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optional(str()),
  TURNSTILE_SECRET_KEY: optional(str()),
  NEXT_PUBLIC_POSTHOG_KEY: optional(str()),
  NEXT_PUBLIC_POSTHOG_HOST: optional(z.url()),
  // Christmas theme: "auto" shows it Dec 20 to Jan 6 (Lagos time), "on" always, "off" never.
  NEXT_PUBLIC_SEASONAL_THEME: optional(z.enum(["auto", "on", "off"])),
  SENTRY_DSN: optional(z.url()),
  SENTRY_AUTH_TOKEN: optional(str()),
  ADMIN_EMAILS: optional(str()),
  // Web push (VAPID). Push stays off until all three are set.
  VAPID_PUBLIC_KEY: optional(str()),
  VAPID_PRIVATE_KEY: optional(str()),
  VAPID_SUBJECT: optional(z.string().regex(/^(mailto:|https:\/\/)/, "must start with mailto: or https://")),
  // Development only: caps businesses per search and scans per request so a
  // live test spends few credits. Ignored when NODE_ENV is production.
  DEV_CREDIT_CAP: optional(z.coerce.number().int().positive()),
});

export type Env = z.infer<typeof envSchema>;

type EnvSource = Record<string, string | undefined>;

/**
 * Validates an env source and returns typed values, or throws an error that
 * names every missing or invalid variable.
 */
export function parseEnv(source: EnvSource): Env {
  const result = envSchema.safeParse(source);

  if (result.success) return result.data;

  const missing: string[] = [];
  const invalid: string[] = [];

  for (const issue of result.error.issues) {
    const name = String(issue.path[0]);
    const isMissing = emptyToUndefined(source[name]) === undefined;
    if (isMissing) missing.push(`  - ${name}`);
    else invalid.push(`  - ${name}: ${issue.message}`);
  }

  const lines = ["❌ Invalid environment variables. Check your .env.local file."];
  if (missing.length) lines.push("", "Missing required variables:", ...missing);
  if (invalid.length) lines.push("", "Invalid values:", ...invalid);
  lines.push("", "See .env.example for the full list.");

  throw new Error(lines.join("\n"));
}

export const env = parseEnv(process.env);
