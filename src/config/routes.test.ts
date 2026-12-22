import { describe, expect, it } from "vitest";
import { isProtectedPath, routes } from "@/config/routes";

describe("isProtectedPath", () => {
  it.each(["/overview", "/searches/srch_1", "/settings/team", "/onboarding"])(
    "protects %s",
    (path) => expect(isProtectedPath(path)).toBe(true),
  );

  it.each(["/", "/login", "/r/abc123", "/p/abc123", "/pricing", "/overviewer", "/invite/tok"])(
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
