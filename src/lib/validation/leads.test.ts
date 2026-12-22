import { describe, expect, it } from "vitest";
import { DEFAULT_VIEW } from "@/lib/leads/view-state";
import { leadNotesSchema, savedViewSchema } from "./leads";

describe("savedViewSchema", () => {
  it("accepts a named view", () => {
    expect(savedViewSchema.safeParse({ name: "  Hot dentists ", state: DEFAULT_VIEW }).data?.name).toBe("Hot dentists");
  });

  it("requires a short name", () => {
    expect(savedViewSchema.safeParse({ name: " ", state: DEFAULT_VIEW }).error?.issues[0].message).toBe("Name the view.");
    expect(savedViewSchema.safeParse({ name: "x".repeat(41), state: DEFAULT_VIEW }).success).toBe(false);
  });

  it("rejects invalid view state", () => {
    expect(savedViewSchema.safeParse({ name: "A", state: { ...DEFAULT_VIEW, minScore: -1 } }).success).toBe(false);
  });
});

describe("leadNotesSchema", () => {
  it("accepts notes up to the limit, including empty", () => {
    expect(leadNotesSchema.safeParse({ leadId: "lead_abc", notes: "" }).success).toBe(true);
    expect(leadNotesSchema.safeParse({ leadId: "lead_abc", notes: "x".repeat(5001) }).success).toBe(false);
  });

  it("rejects ids that are not leads", () => {
    expect(leadNotesSchema.safeParse({ leadId: "ws_abc", notes: "" }).success).toBe(false);
  });
});
