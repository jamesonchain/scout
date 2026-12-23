import { describe, expect, it } from "vitest";
import { NOTIFICATION_EVENTS, NOTIFICATION_TYPES, isNotificationType } from "./notifications";

describe("notification events", () => {
  it("describes every type, with in-app on by default", () => {
    for (const type of NOTIFICATION_TYPES) {
      expect(NOTIFICATION_EVENTS[type].label).toBeTruthy();
      expect(NOTIFICATION_EVENTS[type].defaults.inApp).toBe(true);
    }
  });

  it("recognises known types only", () => {
    expect(isNotificationType("report_opened")).toBe(true);
    expect(isNotificationType("anything_else")).toBe(false);
  });
});
