import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { outreachLogSchema } from "./outreach-log";

describe("outreachLogSchema", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-23T15:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("reads a logged email with a follow up date", () => {
    expect(outreachLogSchema.parse({ channel: "email", status: "sent", note: "  Sent the friendly one ", followUpOn: "2026-12-27" })).toEqual({
      channel: "email",
      status: "sent",
      note: "Sent the friendly one",
      followUpOn: new Date("2026-12-27T09:00:00.000Z"),
    });
  });

  it("allows no note and no follow up", () => {
    expect(outreachLogSchema.parse({ channel: "whatsapp", status: "replied", note: "", followUpOn: "" })).toMatchObject({
      note: null,
      followUpOn: null,
    });
  });

  it("accepts today but not the past or far future", () => {
    expect(outreachLogSchema.safeParse({ channel: "email", status: "sent", note: "", followUpOn: "2026-12-23" }).success).toBe(true);
    const past = outreachLogSchema.safeParse({ channel: "email", status: "sent", note: "", followUpOn: "2026-12-22" });
    expect(past.error?.issues[0]?.message).toBe("Pick today or a later date.");
    const far = outreachLogSchema.safeParse({ channel: "email", status: "sent", note: "", followUpOn: "2028-01-01" });
    expect(far.error?.issues[0]?.message).toBe("Pick a date within a year.");
  });

  it("names a missing channel or status", () => {
    const result = outreachLogSchema.safeParse({ channel: "fax", status: "lost", note: "", followUpOn: "" });
    expect(result.error?.issues.map((i) => i.message)).toEqual(["Choose how you reached them.", "Choose what happened."]);
  });
});
