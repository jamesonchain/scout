import { describe, expect, it } from "vitest";
import { isProtectedPath } from "@/config/routes";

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
