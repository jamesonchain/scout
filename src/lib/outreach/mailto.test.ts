import { describe, expect, it } from "vitest";
import { buildMailto } from "./mailto";

describe("buildMailto", () => {
  it("addresses the email and encodes subject and body", () => {
    const href = buildMailto({ to: "owner@rileys.com", subject: "A quick idea & more", body: "Hi there,\n\nSee this." });
    expect(href).toBe("mailto:owner@rileys.com?subject=A%20quick%20idea%20%26%20more&body=Hi%20there%2C%0D%0A%0D%0ASee%20this.");
  });

  it("leaves the recipient empty when no email was found", () => {
    expect(buildMailto({ to: null, subject: "Hi", body: "Body" })).toBe("mailto:?subject=Hi&body=Body");
  });

  it("round trips the body exactly", () => {
    const body = "Line one\nhttps://scout.example/r/a-b?x=1&y=2\nP.S. \"no thanks\"";
    const href = buildMailto({ to: "a@b.co", subject: "S", body });
    const decoded = decodeURIComponent(new URL(href).searchParams.get("body") ?? "");
    expect(decoded.replace(/\r\n/g, "\n")).toBe(body);
  });

  it("does not let a crafted address add extra fields", () => {
    const href = buildMailto({ to: "a@b.co?bcc=x@y.z", subject: "S", body: "B" });
    expect(href.startsWith("mailto:a@b.co%3Fbcc%3Dx@y.z?")).toBe(true);
  });
});
