import { describe, expect, it } from "vitest";
import { templateEditSchema } from "./templates";

describe("templateEditSchema", () => {
  it("accepts an email edit with a subject", () => {
    const parsed = templateEditSchema.parse({ templateId: "no_website", subject: " Hello {business} ", body: " Hi " });
    expect(parsed).toEqual({ templateId: "no_website", subject: "Hello {business}", body: "Hi" });
  });

  it("needs a subject for emails", () => {
    const result = templateEditSchema.safeParse({ templateId: "weak_site", subject: "", body: "Hi" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["subject"]);
  });

  it("drops the subject for messages and call scripts", () => {
    expect(templateEditSchema.parse({ templateId: "message_opener", subject: "ignored", body: "Hi" }).subject).toBeNull();
    expect(templateEditSchema.parse({ templateId: "call_script", body: "Opening" }).subject).toBeNull();
  });

  it("rejects unknown templates and empty bodies", () => {
    expect(templateEditSchema.safeParse({ templateId: "nope", body: "Hi" }).success).toBe(false);
    expect(templateEditSchema.safeParse({ templateId: "breakup", subject: "Bye", body: "  " }).success).toBe(false);
  });
});
