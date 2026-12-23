import { describe, expect, it } from "vitest";
import { groupDueDeals } from "./reminder-groups";

const deal = (id: string, userId: string | null, workspaceId = "ws_1") => ({
  id,
  workspaceId,
  userId,
  email: userId ? `${userId}@example.com` : null,
});

describe("groupDueDeals", () => {
  it("gives each person one digest per workspace", () => {
    const groups = groupDueDeals([deal("d1", "u_ana"), deal("d2", "u_ana"), deal("d3", "u_ben")]);
    expect(groups.map((g) => [g.userId, g.deals.map((d) => d.id)])).toEqual([
      ["u_ana", ["d1", "d2"]],
      ["u_ben", ["d3"]],
    ]);
  });

  it("keeps workspaces apart for the same person", () => {
    const groups = groupDueDeals([deal("d1", "u_ana", "ws_1"), deal("d2", "u_ana", "ws_2")]);
    expect(groups.map((g) => g.workspaceId)).toEqual(["ws_1", "ws_2"]);
  });

  it("leaves out deals with nobody to remind", () => {
    expect(groupDueDeals([deal("d1", null)])).toEqual([]);
  });
});
