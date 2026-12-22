import { TEST_WEBHOOK_SECRET } from "../../src/test/sign-webhook";

/** Product ids the e2e server sells, standing in for the real Polar products. */
export const E2E_PRODUCTS = {
  starter: "e2e_prod_starter",
  pro_monthly: "e2e_prod_pro_monthly",
  pro_yearly: "e2e_prod_pro_yearly",
  agency: "e2e_prod_agency",
  topup: "e2e_prod_topup",
} as const;

/** Billing settings for the e2e server: a fake token, test products and a test webhook secret. */
export const E2E_BILLING_ENV = {
  POLAR_ACCESS_TOKEN: "polar_oat_e2e_not_a_real_token",
  POLAR_SERVER: "sandbox",
  POLAR_WEBHOOK_SECRET: TEST_WEBHOOK_SECRET,
  POLAR_PRODUCT_STARTER: E2E_PRODUCTS.starter,
  POLAR_PRODUCT_PRO_MONTHLY: E2E_PRODUCTS.pro_monthly,
  POLAR_PRODUCT_PRO_YEARLY: E2E_PRODUCTS.pro_yearly,
  POLAR_PRODUCT_AGENCY: E2E_PRODUCTS.agency,
  POLAR_PRODUCT_TOPUP: E2E_PRODUCTS.topup,
};
