import { describe, expect, it } from "vitest";
import { capForDev, devCreditCap } from "./dev-cap";

describe("devCreditCap", () => {
  it("reads a positive whole number in development", () => {
    expect(devCreditCap({ NODE_ENV: "development", DEV_CREDIT_CAP: "5" })).toBe(5);
    expect(devCreditCap({ NODE_ENV: "test", DEV_CREDIT_CAP: " 3 " })).toBe(3);
  });

  it("is off in production even when set", () => {
    expect(devCreditCap({ NODE_ENV: "production", DEV_CREDIT_CAP: "5" })).toBeNull();
  });

  it("is off when unset, zero or not a whole number", () => {
    expect(devCreditCap({ NODE_ENV: "development" })).toBeNull();
    expect(devCreditCap({ NODE_ENV: "development", DEV_CREDIT_CAP: "" })).toBeNull();
    expect(devCreditCap({ NODE_ENV: "development", DEV_CREDIT_CAP: "0" })).toBeNull();
    expect(devCreditCap({ NODE_ENV: "development", DEV_CREDIT_CAP: "2.5" })).toBeNull();
    expect(devCreditCap({ NODE_ENV: "development", DEV_CREDIT_CAP: "-1" })).toBeNull();
  });
});

describe("capForDev", () => {
  it("lowers a limit to the cap", () => {
    expect(capForDev(100, { NODE_ENV: "development", DEV_CREDIT_CAP: "5" })).toBe(5);
  });

  it("keeps a limit already under the cap", () => {
    expect(capForDev(3, { NODE_ENV: "development", DEV_CREDIT_CAP: "5" })).toBe(3);
  });

  it("keeps the limit in production", () => {
    expect(capForDev(100, { NODE_ENV: "production", DEV_CREDIT_CAP: "5" })).toBe(100);
  });
});
