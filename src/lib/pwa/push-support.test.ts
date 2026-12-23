import { describe, expect, it } from "vitest";
import { detectPushSupport, isIOSDevice, vapidKeyToBytes } from "./push-support";

const full = { hasServiceWorker: true, hasPushManager: true, hasNotification: true, isIOS: false, isStandalone: false };

describe("detectPushSupport", () => {
  it("is supported when the browser has every piece", () => {
    expect(detectPushSupport(full)).toBe("supported");
  });

  it("asks iPhone users to add Scout to the Home Screen first", () => {
    expect(detectPushSupport({ ...full, hasPushManager: false, hasNotification: false, isIOS: true })).toBe(
      "ios-needs-install",
    );
  });

  it("works on an iPhone once installed", () => {
    expect(detectPushSupport({ ...full, isIOS: true, isStandalone: true })).toBe("supported");
  });

  it("is unsupported elsewhere without push", () => {
    expect(detectPushSupport({ ...full, hasPushManager: false })).toBe("unsupported");
    expect(detectPushSupport({ ...full, hasPushManager: false, isIOS: true, isStandalone: true })).toBe("unsupported");
  });
});

describe("isIOSDevice", () => {
  it("spots iPhones and iPads, including desktop-mode iPads", () => {
    expect(isIOSDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 5)).toBe(true);
    expect(isIOSDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe(true);
    expect(isIOSDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe(false);
    expect(isIOSDevice("Mozilla/5.0 (Linux; Android 15)", 5)).toBe(false);
  });
});

describe("vapidKeyToBytes", () => {
  it("decodes base64url without padding", () => {
    expect([...vapidKeyToBytes("AQID_-8")]).toEqual([1, 2, 3, 255, 239]);
  });
});
