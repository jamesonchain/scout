import { describe, expect, it } from "vitest";
import { chooseScanAction } from "./cache";

const now = new Date("2026-06-15T12:00:00Z");
const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000);
const daysAhead = (d: number) => new Date(now.getTime() + d * 86_400_000);

describe("chooseScanAction", () => {
  it("starts a new scan when the domain was never scanned", () => {
    expect(chooseScanAction(null, now)).toBe("new");
  });

  it("reuses a completed scan until it expires", () => {
    expect(chooseScanAction({ status: "completed", createdAt: minutesAgo(60), expiresAt: daysAhead(3) }, now)).toBe("reuse");
    expect(chooseScanAction({ status: "completed", createdAt: minutesAgo(60), expiresAt: daysAhead(-1) }, now)).toBe("new");
    expect(chooseScanAction({ status: "completed", createdAt: minutesAgo(60), expiresAt: null }, now)).toBe("new");
  });

  it("joins a scan that is still in progress", () => {
    expect(chooseScanAction({ status: "queued", createdAt: minutesAgo(1), expiresAt: null }, now)).toBe("join");
    expect(chooseScanAction({ status: "running", createdAt: minutesAgo(10), expiresAt: null }, now)).toBe("join");
  });

  it("replaces a scan that has been stuck for 15 minutes", () => {
    expect(chooseScanAction({ status: "running", createdAt: minutesAgo(16), expiresAt: null }, now)).toBe("new");
  });

  it("retries after a failed scan", () => {
    expect(chooseScanAction({ status: "failed", createdAt: minutesAgo(2), expiresAt: null }, now)).toBe("new");
  });
});
