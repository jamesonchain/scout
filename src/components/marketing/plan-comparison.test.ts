import { describe, expect, it } from "vitest";
import { getPlan } from "@/config/plans";
import { COMPARISON_ROWS } from "./plan-comparison";

const row = (label: string) => COMPARISON_ROWS.find((r) => r.label === label)!;

describe("plan comparison", () => {
  it("prices plans from the config", () => {
    expect(row("Price").value(getPlan("trial"))).toBe("Free");
    expect(row("Price").value(getPlan("starter"))).toBe("$29 once");
    expect(row("Price").value(getPlan("pro_monthly"))).toBe("$49/month or $390/year");
    expect(row("Price").value(getPlan("agency"))).toBe("$149 once");
  });

  it("shows leads and seats from the config", () => {
    expect(row("Leads").value(getPlan("pro_monthly"))).toBe("400 every month");
    expect(row("Leads").value(getPlan("agency"))).toBe("1,000");
    expect(row("Seats").value(getPlan("agency"))).toBe("3");
  });

  it("follows plan features", () => {
    expect(row("Proposals with online accept").value(getPlan("starter"))).toBe(false);
    expect(row("White label reports").value(getPlan("pro_monthly"))).toBe(true);
    expect(row("No Scout watermark").value(getPlan("trial"))).toBe(false);
    expect(row("No Scout watermark").value(getPlan("starter"))).toBe(true);
    expect(row("CRM export (HubSpot, Pipedrive, Sheets)").value(getPlan("trial"))).toBe(false);
    expect(row("CRM export (HubSpot, Pipedrive, Sheets)").value(getPlan("starter"))).toBe(true);
  });
});
