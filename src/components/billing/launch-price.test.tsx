import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { launchOfferView } from "@/config/launch-offer";

vi.mock("@/components/billing/buy-button", () => ({ BuyButton: ({ children }: { children: React.ReactNode }) => <button>{children}</button> }));

const { msUntilOfferEnds } = await import("./launch-price");
const { PlanPicker } = await import("./plan-picker");
const { PricingPlans } = await import("@/components/marketing/pricing-plans");
const { LaunchOfferNote } = await import("@/components/marketing/pricing-fine-print");

const before = launchOfferView(new Date("2027-01-15T12:00:00Z"))!;
const after = launchOfferView(new Date("2027-01-21T09:00:00Z"));
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("Starter's launch price on the cards", () => {
  it("shows $29 crossed out, then $19 and the deadline, before 20 Jan 2027", () => {
    const html = renderToStaticMarkup(<PricingPlans launchOffer={before} />);
    expect(html).toMatch(/<s[^>]*><span class="sr-only">Normally <\/span>\$29<\/s>/);
    expect(text(html)).toContain(", launch price $19 once");
    expect(text(html)).toContain("Launch price until 20 Jan 2027");
  });

  it("shows only the list price after the deadline", () => {
    expect(after).toBeNull();
    const html = renderToStaticMarkup(<PricingPlans launchOffer={after} />);
    expect(html).not.toContain('data-testid="launch-price"');
    expect(text(html)).not.toContain("Launch price until");
    expect(text(html)).toContain("Starter $29 once");
  });

  it("shows the same offer on the billing page's plans", () => {
    const props = { currentPlanId: null, hasActiveSubscription: false, canManage: true, billingEnabled: true };
    expect(text(renderToStaticMarkup(<PlanPicker {...props} launchOffer={before} />))).toContain("Launch price until 20 Jan 2027");
    expect(renderToStaticMarkup(<PlanPicker {...props} launchOffer={after} />)).not.toContain('data-testid="launch-price"');
  });

  it("ends in the browser at the deadline, even on a page cached before it", () => {
    const deadline = Date.parse("2027-01-21T00:00:00+01:00");
    expect(msUntilOfferEnds(before, deadline - 5_000)).toBe(5_000);
    expect(msUntilOfferEnds(before, deadline + 1)).toBe(0);
    expect(msUntilOfferEnds(before, Date.parse("2026-01-01T00:00:00Z"))).toBeNull();
  });

  it("explains the contest and that $19 leads never expire", () => {
    const note = text(renderToStaticMarkup(<LaunchOfferNote offer={before} />));
    expect(note).toContain("Why $19 until 20 January?");
    expect(note).toContain("Hackmas, a contest for new products that ends on 20 January 2027");
    expect(note).toContain("goes back to $29");
    expect(note).toContain("Leads you buy at $19 never expire");
  });
});
