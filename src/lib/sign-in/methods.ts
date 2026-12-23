import { PROVIDER_LABELS, isSocialProvider, type SocialProvider } from "./providers";

/** A way to get into an account: an email link, or a connected provider. */
export type SignInMethod = "email" | SocialProvider;

export const METHOD_LABELS: Record<SignInMethod, string> = { email: "Email link", ...PROVIDER_LABELS };

/**
 * The sign in methods an account has. Every account can use an email link
 * to its own address while magic link sign in is on; each connected
 * provider adds one more. Unknown provider ids are ignored.
 */
export function signInMethods(providerIds: readonly string[], options: { emailLink: boolean }): SignInMethod[] {
  const providers = [...new Set(providerIds.filter(isSocialProvider))];
  return [...(options.emailLink ? (["email"] as const) : []), ...providers];
}

/**
 * Whether a method can be removed: it must be one the account has, it must
 * not be the last one, and the email link belongs to the account's address,
 * so it is never removed on its own.
 */
export function canRemoveMethod(methods: readonly SignInMethod[], method: SignInMethod): boolean {
  if (method === "email") return false;
  return methods.includes(method) && methods.length > 1;
}
