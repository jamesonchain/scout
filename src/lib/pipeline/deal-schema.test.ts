import { describe, expect, it } from "vitest";
import { dealFormSchema } from "./deal-schema";

const base = { title: "Riley's Roofing", value: "", nextStep: "", nextStepAt: "", lostReason: "" };

describe("dealFormSchema", () => {
  it("turns empty fields into nothing", () => {
    expect(dealFormSchema.parse(base)).toEqual({
      title: "Riley's Roofing",
      value: 0,
      nextStep: null,
      nextStepAt: null,
      lostReason: null,
    });
  });

  it("parses the value and the next step date", () => {
    const parsed = dealFormSchema.parse({ ...base, value: "$2,400", nextStep: " Send proposal ", nextStepAt: "2027-01-05" });
    expect(parsed.value).toBe(240_000);
    expect(parsed.nextStep).toBe("Send proposal");
    expect(parsed.nextStepAt?.toISOString()).toBe("2027-01-05T12:00:00.000Z");
  });

  it("explains a bad value", () => {
    const result = dealFormSchema.safeParse({ ...base, value: "lots" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Enter an amount like 1500 or 1,500.00.");
  });

  it("rejects a bad date", () => {
    expect(dealFormSchema.safeParse({ ...base, nextStepAt: "2027-02-31" }).success).toBe(false);
  });

  it("requires a name", () => {
    expect(dealFormSchema.safeParse({ ...base, title: "  " }).success).toBe(false);
  });
});
