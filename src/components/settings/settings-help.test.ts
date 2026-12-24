import { describe, expect, it } from "vitest";
import { guideSection } from "@/content/guide";
import { settingsHelpSection } from "./settings-help";

describe("settingsHelpSection", () => {
  it("maps each settings tab to its guide section", () => {
    expect(settingsHelpSection("/settings/billing")).toBe("credits");
    expect(settingsHelpSection("/settings/team")).toBe("team");
    expect(settingsHelpSection("/settings/branding")).toBe("white-label");
    expect(settingsHelpSection("/settings/notifications")).toBe("notifications");
    expect(settingsHelpSection("/settings/templates")).toBe("templates");
  });

  it("falls back to the settings section for other tabs", () => {
    expect(settingsHelpSection("/settings")).toBe("settings");
    expect(settingsHelpSection("/settings/outreach")).toBe("settings");
  });

  it("only names sections that exist in the guide", () => {
    for (const path of ["/settings", "/settings/billing", "/settings/team", "/settings/branding", "/settings/notifications", "/settings/templates"]) {
      expect(() => guideSection(settingsHelpSection(path))).not.toThrow();
    }
  });
});
