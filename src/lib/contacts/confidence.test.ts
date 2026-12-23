import { describe, expect, it } from "vitest";
import { contactConfidence } from "./confidence";

const email = (o: Partial<Parameters<typeof contactConfidence>[0] & { kind: "email" }> = {}) =>
  contactConfidence({ kind: "email", source: "website", how: "mailto", onDomain: true, freeMail: false, mxValid: true, ...o });

describe("contactConfidence", () => {
  it("trusts a mailto on the business's own domain most", () => {
    expect(email()).toBe("high");
    expect(email({ mxValid: null })).toBe("high");
  });

  it("is less sure of emails read from text or a listing", () => {
    expect(email({ how: "text" })).toBe("medium");
    expect(email({ source: "listing", how: undefined })).toBe("medium");
  });

  it("accepts a mailbox provider address but doubts a stranger's domain", () => {
    expect(email({ onDomain: false, freeMail: true })).toBe("medium");
    expect(email({ onDomain: false, freeMail: false })).toBe("low");
  });

  it("marks any email whose domain takes no mail as low", () => {
    expect(email({ mxValid: false })).toBe("low");
  });

  it("rates other kinds of contact by where they came from", () => {
    expect(contactConfidence({ kind: "phone", source: "listing" })).toBe("high");
    expect(contactConfidence({ kind: "social", source: "website" })).toBe("high");
    expect(contactConfidence({ kind: "social", source: "listing" })).toBe("medium");
    expect(contactConfidence({ kind: "person", source: "website" })).toBe("medium");
  });
});
