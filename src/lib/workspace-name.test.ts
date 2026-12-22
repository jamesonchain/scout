import { describe, expect, it } from "vitest";
import { defaultWorkspaceName } from "@/lib/workspace-name";

describe("defaultWorkspaceName", () => {
  it("uses the first name", () => {
    expect(defaultWorkspaceName({ name: "Jane Doe", email: "j@x.com" })).toBe("Jane's workspace");
  });

  it("handles names ending in s", () => {
    expect(defaultWorkspaceName({ name: "James Peters", email: "j@x.com" })).toBe(
      "James' workspace",
    );
  });

  it("falls back to the email local part", () => {
    expect(defaultWorkspaceName({ name: "", email: "studio@x.com" })).toBe("Studio's workspace");
    expect(defaultWorkspaceName({ name: null, email: "alex@x.com" })).toBe("Alex's workspace");
  });
});
