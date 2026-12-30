import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

// Any database or auth server access from the proxy fails the test.
vi.mock("@/db", () => {
  throw new Error("The proxy must not import the database.");
});
vi.mock("@/lib/auth", () => {
  throw new Error("The proxy must not import the auth server, which reads the database.");
});

const { proxy } = await import("./proxy");

const SRC = path.join(__dirname);

/** Every file under src/ the proxy loads at runtime, following its imports (type-only imports are erased). */
function importGraph(entry: string, seen = new Set<string>()): Set<string> {
  if (seen.has(entry)) return seen;
  seen.add(entry);
  const code = readFileSync(entry, "utf8");
  for (const [, from, dynamic] of code.matchAll(/(?:import|export)(?!\s+type\s)[^"';]*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g)) {
    const spec = from ?? dynamic;
    if (!spec || !(spec.startsWith("@/") || spec.startsWith("."))) continue;
    const base = spec.startsWith("@/") ? path.join(SRC, spec.slice(2)) : path.resolve(path.dirname(entry), spec);
    const file = [".ts", ".tsx", "/index.ts", "/index.tsx"].map((ext) => base + ext).find(existsSync);
    if (file) importGraph(file, seen);
  }
  return seen;
}

const request = (pathname: string, cookie?: string) =>
  new NextRequest(new URL(pathname, "https://tryscout.website"), { headers: cookie ? { cookie } : {} });

describe("the proxy (middleware)", () => {
  it("never loads the database, the auth server or anything server-only", () => {
    const files = [...importGraph(path.join(SRC, "proxy.ts"))].map((f) => path.relative(SRC, f));
    expect(files.length).toBeGreaterThan(3);
    expect(files.filter((f) => f.startsWith("db/") || f.startsWith("server/") || f === "lib/auth.ts")).toEqual([]);
  });

  it("decides every path from the cookie alone", () => {
    const signedOut = proxy(request("/leads?view=all"));
    expect(signedOut.status).toBe(307);
    expect(signedOut.headers.get("location")).toBe("https://tryscout.website/login?next=%2Fleads%3Fview%3Dall");

    const signedIn = proxy(request("/leads", "__Secure-better-auth.session_token=abc.def"));
    expect(signedIn.headers.get("location")).toBeNull();
    expect(signedIn.status).toBe(200);

    for (const open of ["/", "/login", "/pricing", "/sign-out"]) expect(proxy(request(open)).status).toBe(200);
    expect(proxy(request("/blog/no-such-post")).status).toBe(404);
  });
});
