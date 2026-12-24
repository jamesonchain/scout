import { describe, expect, it } from "vitest";
import { isProtectedPath, routes } from "@/config/routes";

describe("isProtectedPath", () => {
  it.each(["/overview", "/searches/srch_1", "/settings/team", "/onboarding", "/app/help"])(
    "protects %s",
    (path) => expect(isProtectedPath(path)).toBe(true),
  );

  it.each(["/", "/login", "/signup", "/r/abc123", "/p/abc123", "/pricing", "/overviewer", "/invite/tok", "/how-it-works", "/apple-icon.png"])(
    "leaves %s public",
    (path) => expect(isProtectedPath(path)).toBe(false),
  );
});

describe("public report routes", () => {
  it("live outside the signed in area", () => {
    expect(routes.report("acme-abc")).toBe("/r/acme-abc");
    expect(routes.reportPdf("acme-abc")).toBe("/r/acme-abc/pdf");
    expect(isProtectedPath(routes.report("acme-abc"))).toBe(false);
  });
});

describe("help routes", () => {
  it("are public", () => {
    expect(routes.helpArticle("cold-email")).toBe("/help/cold-email");
    expect(isProtectedPath(routes.help)).toBe(false);
    expect(isProtectedPath(routes.helpArticle("cold-email"))).toBe(false);
  });
});

describe("pipeline and proposal routes", () => {
  it("keeps the builder private and the accept page public", () => {
    expect(isProtectedPath(routes.pipeline)).toBe(true);
    expect(isProtectedPath(routes.proposal("prop_1"))).toBe(true);
    expect(routes.publicProposal("acme-abc")).toBe("/p/acme-abc");
    expect(isProtectedPath(routes.publicProposal("acme-abc"))).toBe(false);
  });
});

describe("marketing routes", () => {
  it("are public", () => {
    const paths = [
      routes.pricing,
      routes.features,
      routes.examples,
      routes.example("acme-plumbing"),
      routes.forAudience("agencies"),
      routes.blog,
      routes.blogPost("first-post"),
      routes.changelog,
      routes.privacy,
      routes.terms,
      routes.refundPolicy,
      routes.acceptableUse,
    ];
    for (const path of paths) expect(isProtectedPath(path)).toBe(false);
  });

  it("build nested paths", () => {
    expect(routes.example("acme")).toBe("/examples/acme");
    expect(routes.forAudience("web-designers")).toBe("/for/web-designers");
    expect(routes.blogPost("hello")).toBe("/blog/hello");
  });
});

describe("admin routes", () => {
  it("need a signed in user", () => {
    expect(isProtectedPath(routes.admin)).toBe(true);
    expect(isProtectedPath(routes.adminCosts)).toBe(true);
    expect(isProtectedPath(routes.adminProfitCsv)).toBe(true);
  });
});
