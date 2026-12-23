import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site";
import { EMAIL_LOGO_PATH, emailLayout } from "./layout";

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
