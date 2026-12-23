/** Social sign in providers Scout knows about, in the order they are shown. */
export const SOCIAL_PROVIDERS = ["google", "github", "apple"] as const;
export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number];

export const PROVIDER_LABELS: Record<SocialProvider, string> = {
  google: "Google",
  github: "GitHub",
  apple: "Apple",
};

type ProviderEnv = {
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  AUTH_APPLE_ENABLED?: "true" | "false";
  APPLE_CLIENT_ID?: string;
  APPLE_CLIENT_SECRET?: string;
};

/**
 * Which social providers are switched on. Google is always on (its keys are
 * required). GitHub needs both keys. Apple is behind the AUTH_APPLE_ENABLED
 * flag and also needs both keys, so turning the flag on without keys
 * changes nothing.
 */
export function enabledProviders(env: ProviderEnv): Record<SocialProvider, boolean> {
  return {
    google: true,
    github: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
    apple: env.AUTH_APPLE_ENABLED === "true" && Boolean(env.APPLE_CLIENT_ID && env.APPLE_CLIENT_SECRET),
  };
}

/** True for provider ids Scout can show, so untrusted input can be narrowed. */
export function isSocialProvider(value: string): value is SocialProvider {
  return (SOCIAL_PROVIDERS as readonly string[]).includes(value);
}
