import { describe, expect, it } from "vitest";
import { MESSAGE_SYSTEM_PROMPT } from "@/lib/outreach/message-prompt";
import { modelMessageCopySchema } from "@/lib/outreach/message-schema";
import { OUTREACH_SYSTEM_PROMPT } from "@/lib/outreach/prompt";
import { modelOutreachCopySchema } from "@/lib/outreach/schema";
import { REDESIGN_SYSTEM_PROMPT, modelRedesignCopySchema } from "@/lib/reports/redesign-copy";
import { offlineAi } from "./offline-ai";

const ask = async (system: string, prompt: string) =>
  JSON.parse((await offlineAi.generateJson({ system, prompt, schema: {} })).text);

describe("offlineAi", () => {
  it("writes outreach copy that passes the outreach schema", async () => {
    const copy = modelOutreachCopySchema.parse(await ask(OUTREACH_SYSTEM_PROMPT, "Business: Riley's Roofing\nCity: Austin"));
    expect(copy.subjects[0]).toContain("Riley's Roofing");
    expect(copy.emails.direct).toContain("{{report_link}}");
  });

  it("writes messages that pass the message schema", async () => {
    const copy = modelMessageCopySchema.parse(await ask(MESSAGE_SYSTEM_PROMPT, "Business: Beauty Hair Salon\nCity: Lagos"));
    expect(copy.opener).toContain("Beauty Hair Salon");
    expect(copy.callScript.priceAnswer).toContain("fixed price");
  });

  it("writes redesign copy that passes the redesign schema", async () => {
    const copy = modelRedesignCopySchema.parse(await ask(REDESIGN_SYSTEM_PROMPT, "Business name: Riley's Roofing\nCity: Austin"));
    expect(copy.headline).toBe("Riley's Roofing, serving Austin");
    expect(copy.services).toHaveLength(3);
  });

  it("refuses prompts it does not know", async () => {
    await expect(offlineAi.generateJson({ system: "Other", prompt: "", schema: {} })).rejects.toThrow("offline AI");
  });
});
