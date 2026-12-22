import { describe, expect, it } from "vitest";
import { isValidStorageKey } from "./types";

describe("isValidStorageKey", () => {
  it("accepts path-like keys", () => {
    expect(isValidStorageKey("scans/scan_abc123/desktop.jpg")).toBe(true);
    expect(isValidStorageKey("reports/rep_1/report.pdf")).toBe(true);
  });

  it("rejects traversal, absolute paths and odd characters", () => {
    expect(isValidStorageKey("../etc/passwd")).toBe(false);
    expect(isValidStorageKey("/scans/a.jpg")).toBe(false);
    expect(isValidStorageKey("scans//a.jpg")).toBe(false);
    expect(isValidStorageKey("scans/a b.jpg")).toBe(false);
    expect(isValidStorageKey("")).toBe(false);
  });
});
