import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ env: {} as Record<string, string | undefined>, provider: "creem" }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
vi.mock("@/env", () => ({ env: state.env }));
vi.mock("@/server/payments", () => ({ paymentsProviderName: () => state.provider }));

const { currentLaunchOffer, launchDiscountCode } = await import("./launch-offer");

const BEFORE = new Date("2027-01-20T22:00:00Z");
const AFTER = new Date("2027-01-21T00:00:00+01:00");

describe("launchDiscountCode", () => {
  beforeEach(() => {
    state.env.CREEM_LAUNCH_DISCOUNT_CODE = "LAUNCH10";
    state.provider = "creem";
  });

  it("applies the code from the environment to Starter before the deadline", () => {
    expect(launchDiscountCode("starter", BEFORE)).toBe("LAUNCH10");
    expect(currentLaunchOffer(BEFORE)?.priceCents).toBe(1900);
  });

  it("never applies it to other plans", () => {
    for (const plan of ["pro_monthly", "pro_yearly", "agency", "topup"]) expect(launchDiscountCode(plan, BEFORE)).toBeNull();
  });

  it("stops at the deadline", () => {
    expect(launchDiscountCode("starter", AFTER)).toBeNull();
    expect(currentLaunchOffer(AFTER)).toBeNull();
  });

  it("hides the offer when the code is not set or Creem is not the provider", () => {
    state.env.CREEM_LAUNCH_DISCOUNT_CODE = undefined;
    expect(currentLaunchOffer(BEFORE)).toBeNull();
    state.env.CREEM_LAUNCH_DISCOUNT_CODE = "LAUNCH10";
    state.provider = "polar";
    expect(launchDiscountCode("starter", BEFORE)).toBeNull();
    expect(currentLaunchOffer(BEFORE)).toBeNull();
  });
});
