import { describe, expect, it } from "vitest";
import { NOTIFICATION_EVENTS } from "@/config/notifications";
import { planDeliveries, resolveChannels } from "./channels";

describe("resolveChannels", () => {
  it("uses the event's defaults when nothing is saved", () => {
    expect(resolveChannels("scan_finished")).toEqual(NOTIFICATION_EVENTS.scan_finished.defaults);
    expect(resolveChannels("report_opened", null)).toEqual({ inApp: true, push: true, email: true });
  });

  it("lets saved choices override each channel on its own", () => {
    expect(resolveChannels("report_opened", { email: false })).toEqual({ inApp: true, push: true, email: false });
    expect(resolveChannels("scan_finished", { email: true, push: false })).toEqual({
      inApp: true,
      push: false,
      email: true,
    });
  });
});

describe("planDeliveries", () => {
  const ana = { userId: "u_ana", email: "ana@example.com" };
  const ben = { userId: "u_ben", email: "ben@example.com" };

  it("sends every default channel when no one changed anything", () => {
    expect(planDeliveries("credits_low", [ana], new Map())).toEqual([
      { userId: "u_ana", address: ana.email, inApp: true, push: true, email: true },
    ]);
  });

  it("respects each user's own choices", () => {
    const saved = new Map([["u_ben", { inApp: true, push: false, email: false }]]);
    expect(planDeliveries("proposal_accepted", [ana, ben], saved)).toEqual([
      { userId: "u_ana", address: ana.email, inApp: true, push: true, email: true },
      { userId: "u_ben", address: ben.email, inApp: true, push: false, email: false },
    ]);
  });

  it("leaves out a user who turned every channel off", () => {
    const saved = new Map([["u_ana", { inApp: false, push: false, email: false }]]);
    expect(planDeliveries("reply_logged", [ana, ben], saved).map((d) => d.userId)).toEqual(["u_ben"]);
  });

  it("never emails a user without an address", () => {
    const [delivery] = planDeliveries("report_opened", [{ userId: "u_x", email: null }], new Map());
    expect(delivery?.email).toBe(false);
    expect(delivery?.inApp).toBe(true);
  });

  it("drops a user whose only channel is email but who has no address", () => {
    const saved = new Map([["u_x", { inApp: false, push: false, email: true }]]);
    expect(planDeliveries("report_opened", [{ userId: "u_x", email: null }], saved)).toEqual([]);
  });

  it("lists each user once", () => {
    expect(planDeliveries("scan_finished", [ana, ana, ben], new Map())).toHaveLength(2);
  });
});
