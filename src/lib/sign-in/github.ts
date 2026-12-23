import type { GithubProfile } from "better-auth/social-providers";

/** The one scope Scout asks GitHub for: read the account's email addresses. */
export const GITHUB_SCOPES = ["user:email"] as const;

export type GitHubEmail = { email: string; primary: boolean; verified: boolean };

/** The account's primary email, if GitHub has verified it; otherwise null. */
export function primaryVerifiedEmail(emails: readonly GitHubEmail[]): string | null {
  return emails.find((e) => e.primary && e.verified)?.email ?? null;
}

type GitHubUser = { id: number | string; login: string; name: string | null; avatar_url: string };

const API = "https://api.github.com";

/**
 * Better Auth options for the GitHub provider. Only `user:email` is
 * requested (Better Auth also asks for `read:user` by default), and the
 * email is always the primary verified one, never the public profile email,
 * which can be any address. Without one the email is left empty, so sign in
 * stops with "email not found" instead of making an unverified account.
 * Pass `fetchImpl` in tests.
 */
export function githubProviderOptions(input: {
  clientId: string;
  clientSecret: string;
  fetchImpl?: typeof fetch;
}) {
  const fetchJson = async <T>(path: string, accessToken: string): Promise<T | null> => {
    const response = await (input.fetchImpl ?? fetch)(`${API}${path}`, {
      headers: {
        authorization: `Bearer ${accessToken}`,
        accept: "application/vnd.github+json",
        "user-agent": "Scout",
      },
    });
    return response.ok ? ((await response.json()) as T) : null;
  };

  return {
    clientId: input.clientId,
    clientSecret: input.clientSecret,
    disableDefaultScope: true,
    scope: [...GITHUB_SCOPES],
    async getUserInfo(token: { accessToken?: string }) {
      if (!token.accessToken) return null;
      const [profile, emails] = await Promise.all([
        fetchJson<GitHubUser>("/user", token.accessToken),
        fetchJson<GitHubEmail[]>("/user/emails", token.accessToken),
      ]);
      if (!profile) return null;
      const email = primaryVerifiedEmail(emails ?? []);
      return {
        user: {
          name: profile.name || profile.login,
          email,
          image: profile.avatar_url,
          emailVerified: email !== null,
        },
        // Better Auth keys the GitHub account on the profile's id. Only the
        // fields read above are fetched; the rest of the profile is unused.
        data: { ...profile, id: String(profile.id), email } as unknown as GithubProfile,
      };
    },
  };
}
