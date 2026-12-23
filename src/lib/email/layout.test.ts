import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site";
import { EMAIL_LOGO_PATH, emailLayout, withSupportLine } from "./layout";

describe("emailLayout", () => {
  const html = emailLayout({ preheader: "Preview", body: "<p>Hello</p>" });

  it("shows the logo from the site's public folder, at an absolute URL", () => {
    expect(html).toMatch(new RegExp(`<img src="https?://[^"]+${EMAIL_LOGO_PATH}"`));
  });

  it("names the logo for clients that block images", () => {
    expect(html).toContain('alt="Scout"');
  });

  it("tells the reader where to get help", () => {
    expect(html).toContain(`mailto:${siteConfig.supportEmail}`);
    expect(html).not.toMatch(/support@localhost/);
  });
});

describe("withSupportLine", () => {
  it("adds the support address to plain text once", () => {
    const once = withSupportLine("Hello\n");
    expect(once).toBe(`Hello\n\nNeed help? Write to ${siteConfig.supportEmail}.\n`);
    expect(withSupportLine(once)).toBe(once);
  });
});

