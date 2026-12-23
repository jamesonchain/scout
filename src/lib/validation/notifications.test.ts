import { describe, expect, it } from "vitest";
import { notificationIdSchema, notificationPreferenceSchema, pushSubscriptionSchema } from "./notifications";

describe("notificationPreferenceSchema", () => {
  it("accepts a known event with three channels", () => {
    expect(
      notificationPreferenceSchema.safeParse({ type: "scan_finished", inApp: true, push: false, email: true }).success,
    ).toBe(true);
  });

  it("rejects unknown events and missing channels", () => {
    expect(notificationPreferenceSchema.safeParse({ type: "nope", inApp: true, push: true, email: true }).success).toBe(
      false,
    );
    expect(notificationPreferenceSchema.safeParse({ type: "scan_finished", inApp: true }).success).toBe(false);
  });
});

describe("pushSubscriptionSchema", () => {
  const valid = {
    endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
    keys: { p256dh: "BNc...", auth: "tBH..." },
  };

  it("accepts a browser subscription", () => {
    expect(pushSubscriptionSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects plain http endpoints and missing keys", () => {
    expect(pushSubscriptionSchema.safeParse({ ...valid, endpoint: "http://push.example/x" }).success).toBe(false);
    expect(pushSubscriptionSchema.safeParse({ endpoint: valid.endpoint, keys: { p256dh: "x" } }).success).toBe(false);
  });
});

describe("notificationIdSchema", () => {
  it("accepts notification ids only", () => {
    expect(notificationIdSchema.safeParse("ntf_a1B2c3D4").success).toBe(true);
    expect(notificationIdSchema.safeParse("lead_a1B2c3D4").success).toBe(false);
  });
});
