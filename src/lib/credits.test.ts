import { describe, expect, it } from "vitest";
import { creditMeter } from "@/lib/credits";

describe("creditMeter", () => {
  it("is empty at zero or below", () => {
    expect(creditMeter(0, 5)).toEqual({ ratio: 0, level: "empty" });
    expect(creditMeter(-1, 5)).toEqual({ ratio: 0, level: "empty" });
  });

  it("is healthy with most credits left", () => {
    expect(creditMeter(80, 100)).toEqual({ ratio: 0.8, level: "healthy" });
  });

  it("warns below 20 percent", () => {
    expect(creditMeter(19, 100).level).toBe("low");
  });

  it("warns at two credits or fewer even on small plans", () => {
    expect(creditMeter(2, 5).level).toBe("low");
  });

  it("caps the ratio at 1", () => {
    expect(creditMeter(10, 5).ratio).toBe(1);
  });
});
