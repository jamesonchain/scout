import { errors } from "@polar-sh/sdk/2026-10";
import { describe, expect, it } from "vitest";
import { isRejectedEmailError } from "./errors";

const validation = (field: string) =>
  new errors.HTTPValidationError(422, {
    detail: [{ type: "value_error", loc: ["body", "CheckoutProductsCreate", field], msg: "invalid", input: "x" }],
  });

describe("isRejectedEmailError", () => {
  it("spots a refused customer email", () => {
    expect(isRejectedEmailError(validation("customer_email"))).toBe(true);
  });

  it("ignores other validation errors and other failures", () => {
    expect(isRejectedEmailError(validation("products"))).toBe(false);
    expect(isRejectedEmailError(new Error("customer_email"))).toBe(false);
  });
});
