import { describe, expect, it, vi } from "vitest";
import { githubProviderOptions, primaryVerifiedEmail } from "./github";

const emails = [
  { email: "old@example.com", primary: false, verified: true },
  { email: "ada@example.com", primary: true, verified: true },
];

describe("primaryVerifiedEmail", () => {
  it("picks the primary address when it is verified", () => {
    expect(primaryVerifiedEmail(emails)).toBe("ada@example.com");
  });

  it("never falls back to another verified address", () => {
    expect(
      primaryVerifiedEmail([
        { email: "ada@example.com", primary: true, verified: false },
        { email: "old@example.com", primary: false, verified: true },
      ]),
    ).toBeNull();
  });

  it("is null with no addresses", () => {
    expect(primaryVerifiedEmail([])).toBeNull();
  });
});

function fakeGitHub(responses: Record<string, unknown>) {
  return vi.fn(async (url: string | URL | Request) => {
    const path = new URL(String(url)).pathname;
    const body = responses[path];
    return body === undefined ? new Response("", { status: 404 }) : Response.json(body);
  }) as unknown as typeof fetch;
}

const profile = { id: 42, login: "ada", name: "Ada Lovelace", avatar_url: "https://avatars.example/42" };

describe("githubProviderOptions", () => {
  it("asks for user:email only", () => {
    const options = githubProviderOptions({ clientId: "id", clientSecret: "secret" });
    expect(options.disableDefaultScope).toBe(true);
    expect(options.scope).toEqual(["user:email"]);
  });

  it("signs in with the primary verified email, not the public one", async () => {
    const fetchImpl = fakeGitHub({ "/user": { ...profile, email: "public@example.com" }, "/user/emails": emails });
    const info = await githubProviderOptions({ clientId: "id", clientSecret: "s", fetchImpl }).getUserInfo({ accessToken: "t" });
    expect(info?.user).toEqual({
      name: "Ada Lovelace",
      email: "ada@example.com",
      image: profile.avatar_url,
      emailVerified: true,
    });
    expect(info?.data.id).toBe("42");
  });

  it("leaves the email empty when the primary one is not verified", async () => {
    const fetchImpl = fakeGitHub({
      "/user": profile,
      "/user/emails": [{ email: "ada@example.com", primary: true, verified: false }],
    });
    const info = await githubProviderOptions({ clientId: "id", clientSecret: "s", fetchImpl }).getUserInfo({ accessToken: "t" });
    expect(info?.user.email).toBeNull();
    expect(info?.user.emailVerified).toBe(false);
  });

  it("uses the login when the profile has no name", async () => {
    const fetchImpl = fakeGitHub({ "/user": { ...profile, name: null }, "/user/emails": emails });
    const info = await githubProviderOptions({ clientId: "id", clientSecret: "s", fetchImpl }).getUserInfo({ accessToken: "t" });
    expect(info?.user.name).toBe("ada");
  });

  it("gives up when GitHub does not return the profile", async () => {
    const fetchImpl = fakeGitHub({ "/user/emails": emails });
    expect(await githubProviderOptions({ clientId: "id", clientSecret: "s", fetchImpl }).getUserInfo({ accessToken: "t" })).toBeNull();
  });
});
