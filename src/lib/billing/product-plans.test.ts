import { describe, expect, it } from "vitest";
import { planForProduct, productIdsByPlan } from "./product-plans";

const env = {
  POLAR_PRODUCT_STARTER: "prod_starter",
  POLAR_PRODUCT_PRO_MONTHLY: "prod_pro_m",
  POLAR_PRODUCT_PRO_YEARLY: "prod_pro_y",
  POLAR_PRODUCT_AGENCY: undefined,
  POLAR_PRODUCT_TOPUP: "prod_topup",
};

describe("product plans", () => {
  it("lists only the plans with a product id", () => {
    expect(productIdsByPlan(env)).toEqual({
      starter: "prod_starter",
      pro_monthly: "prod_pro_m",
      pro_yearly: "prod_pro_y",
      topup: "prod_topup",
    });
  });

  it("finds the plan a product sells", () => {
    expect(planForProduct(env, "prod_pro_y")).toBe("pro_yearly");
    expect(planForProduct(env, "prod_topup")).toBe("topup");
  });

  it("returns null for unknown or missing products", () => {
    expect(planForProduct(env, "prod_other")).toBeNull();
    expect(planForProduct(env, null)).toBeNull();
  });
});
