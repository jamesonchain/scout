import { describe, expect, it } from "vitest";
import { suggestedFollowUp, templateUseNote, TEMPLATE_ACTIONS } from "./usage";

describe("suggestedFollowUp", () => {
  const now = new Date("2026-12-24T18:30:00Z");

  it("adds the template's days to today, at 9:00 UTC", () => {
    expect(suggestedFollowUp({ followUpDays: 3 }, now)?.toISOString()).toBe("2026-12-27T09:00:00.000Z");
    expect(suggestedFollowUp({ followUpDays: 7 }, now)?.toISOString()).toBe("2026-12-31T09:00:00.000Z");
  });

  it("suggests nothing after the last message", () => {
    expect(suggestedFollowUp({ followUpDays: null }, now)).toBeNull();
  });
});

describe("templateUseNote", () => {
  it("names the template and what was done", () => {
    expect(templateUseNote({ name: "No website" }, "email_open")).toBe("“No website” template, opened in an email app");
    expect(templateUseNote({ name: "Short opener" }, "sms_copy")).toBe("“Short opener” template, copied as a text message");
  });

  it("logs each action on its own channel", () => {
    expect(TEMPLATE_ACTIONS.whatsapp.channel).toBe("whatsapp");
    expect(TEMPLATE_ACTIONS.sms_copy.channel).toBe("sms");
    expect(TEMPLATE_ACTIONS.email_copy.channel).toBe("email");
  });
});
