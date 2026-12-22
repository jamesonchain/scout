import { describe, expect, it } from "vitest";
import { proposalAcceptedEmail } from "./proposal-accepted";

const email = proposalAcceptedEmail({
  businessName: "Riley's Roofing & Co",
  proposalTitle: "Website <redesign>",
  total: "$3,000",
  acceptedByName: "Pat Riley",
  acceptedByEmail: "pat@rileys.test",
  leadUrl: "https://scout.test/leads/lead_1",
});

describe("proposalAcceptedEmail", () => {
  it("names the business and the amount in the subject", () => {
    expect(email.subject).toBe("Riley's Roofing & Co accepted your proposal for $3,000");
  });

  it("escapes text in HTML", () => {
    expect(email.html).toContain("Riley&#39;s Roofing &amp; Co");
    expect(email.html).toContain("Website &lt;redesign&gt;");
  });

  it("says who accepted, in both versions", () => {
    for (const body of [email.html, email.text]) {
      expect(body).toContain("Pat Riley");
      expect(body).toContain("pat@rileys.test");
      expect(body).toContain("https://scout.test/leads/lead_1");
    }
  });
});
