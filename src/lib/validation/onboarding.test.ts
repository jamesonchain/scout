import { describe, expect, it } from "vitest";
import { onboardingSchema } from "@/lib/validation/onboarding";

const valid = { serviceType: "web_design", niche: "Dentists", city: "Austin, TX" };

describe("onboardingSchema", () => {
  it("accepts a complete answer", () => {
    expect(onboardingSchema.parse(valid)).toEqual(valid);
  });

  it("trims and collapses whitespace", () => {
    const parsed = onboardingSchema.parse({ ...valid, niche: "  Hair   salons ", city: " Leeds " });
    expect(parsed.niche).toBe("Hair salons");
    expect(parsed.city).toBe("Leeds");
  });

  it("rejects an unknown service", () => {
    const result = onboardingSchema.safeParse({ ...valid, serviceType: "crypto" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Choose the service you sell.");
  });

  it("rejects a too short niche and city", () => {
    const result = onboardingSchema.safeParse({ ...valid, niche: "a", city: " " });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.path[0])).toEqual(["niche", "city"]);
  });

  it("rejects a missing field with a readable message", () => {
    const result = onboardingSchema.safeParse({ serviceType: "seo", niche: "Gyms" });
    expect(result.error?.issues[0]?.message).toBe("City is required.");
  });
});
