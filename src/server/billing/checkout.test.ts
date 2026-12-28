import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CheckoutInput } from "@/server/payments/types";

const state = vi.hoisted(() => ({ env: {} as Record<string, string | undefined>, inputs: [] as unknown[] }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
vi.mock("@/env", () => ({ env: state.env }));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/server/audit/log", () => ({ writeAudit: vi.fn() }));
vi.mock("@/server/payments", () => ({
  paymentsProviderName: () => "creem",
  getPaymentProvider: () => ({
    name: "creem",
    createCheckout: async (input: unknown) => {
      state.inputs.push(input);
      return { id: "ch_1", url: "https://checkout.creem.io/ch_1" };
    },
  }),
}));

const { startCheckout } = await import("./checkout");

const actor = { id: "usr_1", role: "owner" as const, email: "owner@example.com", name: null };
const lastInput = () => state.inputs.at(-1) as CheckoutInput;

describe("startCheckout with the launch price", () => {
  beforeEach(() => {
    state.env.CREEM_LAUNCH_DISCOUNT_CODE = "LAUNCH10";
    state.inputs.length = 0;
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-01-05T10:00:00Z"));
  });

  it("sends Starter to checkout with the code from the environment", async () => {
    await startCheckout({ workspaceId: "ws_1", actor, planId: "starter" });
    expect(lastInput().discountCode).toBe("LAUNCH10");
  });

  it("uses whatever code the environment holds, never a built in one", async () => {
    state.env.CREEM_LAUNCH_DISCOUNT_CODE = "OTHERCODE";
    await startCheckout({ workspaceId: "ws_1", actor, planId: "starter" });
    expect(lastInput().discountCode).toBe("OTHERCODE");
  });

  it("charges every other plan its full price", async () => {
    for (const planId of ["agency", "topup"] as const) {
      await startCheckout({ workspaceId: "ws_1", actor, planId });
      expect(lastInput().discountCode).toBeNull();
    }
  });

  it("charges Starter $29 after 20 Jan 2027 in Lagos", async () => {
    vi.setSystemTime(new Date("2027-01-20T23:00:00Z"));
    await startCheckout({ workspaceId: "ws_1", actor, planId: "starter" });
    expect(lastInput().discountCode).toBeNull();
  });
});
