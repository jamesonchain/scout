import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MockupPage } from "@/components/mockups/mockup-page";
import { mockupContentSchema } from "@/lib/validation/mockup";
import { exampleMockup, layoutFor, LAYOUT_STYLES, PLACEHOLDERS, ratingLine, redesignMockup } from "./design";
import { mockupStep, showsInterest } from "./interest";
import { listingHours, listingPhoto, ratingSource } from "./listing";
import { isPlaceholder, type MockupFacts } from "./types";

const facts = (over: Partial<MockupFacts> = {}): MockupFacts => ({
  businessName: "Mama Put Kitchen",
  category: "Restaurant",
  city: "Lagos",
  address: "12 Allen Avenue, Ikeja",
  phone: "+234 803 123 4567",
  hours: ["Monday: 9 AM to 9 PM", "Tuesday: 9 AM to 9 PM"],
  rating: 4.6,
  reviewCount: 212,
  ratingSource: "Google",
  photoUrl: null,
  logoUrl: null,
  website: null,
  senderName: "Ada Obi",
  senderStudio: "Obi Studio",
  ...over,
});

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("layoutFor", () => {
  it("matches the kind of business", () => {
    expect(layoutFor("Restaurant")).toBe("food");
    expect(layoutFor("Dessert shop")).toBe("food");
    expect(layoutFor("Hair salon")).toBe("beauty");
    expect(layoutFor("Dentist")).toBe("health");
    expect(layoutFor("Plumber")).toBe("trades");
    expect(layoutFor("Law firm")).toBe("professional");
    expect(layoutFor("Yoga studio")).toBe("fitness");
    expect(layoutFor(null, "florist")).toBe("retail");
    expect(layoutFor("Something else")).toBe("general");
  });
});

describe("exampleMockup: a business with no website", () => {
  const content = exampleMockup(facts(), "food");

  it("uses the listing's own facts and the layout's colors", () => {
    expect(content.headline).toBe("Restaurant in Lagos");
    expect(content.primary).toBe(LAYOUT_STYLES.food.primary);
    expect(content.servicesTitle).toBe("Menu");
    expect(content.ctaLabel).toBe("Call now");
    expect(mockupContentSchema.safeParse(content).success).toBe(true);
  });

  it("invents nothing: what the listing doesn't say is a bracketed placeholder", () => {
    expect(isPlaceholder(content.subheadline)).toBe(true);
    expect(isPlaceholder(content.about)).toBe(true);
    expect(content.services).toHaveLength(3);
    for (const s of content.services) {
      expect(s.title).toBe(PLACEHOLDERS.serviceTitle);
      expect(s.description).toBe(PLACEHOLDERS.serviceDescription);
    }
  });

  it("falls back to the name, and the layout's button, without a category or phone", () => {
    const bare = exampleMockup(facts({ category: null, city: null, phone: null }), "general");
    expect(bare.headline).toBe("Mama Put Kitchen");
    expect(bare.ctaLabel).toBe("Get in touch");
  });

  it("renders no prices, review text or made up services", () => {
    const html = renderToStaticMarkup(<MockupPage kind="example" content={content} facts={facts()} />);
    const page = text(html);
    expect(page).not.toMatch(/[$£€₦]\s?\d|\bper (hour|person)\b|\b\d+ ?(dollars|pounds|naira)\b/i);
    // The rating is the listing's number; there are no quoted reviews.
    expect(page).toContain("Rated 4.6 out of 5 from 212 Google reviews");
    expect(page).not.toMatch(/[“"][^”"]{12,}[”"]\s*[-—]/);
    expect(page).toContain("[Service name]");
    expect(page).toContain("Monday: 9 AM to 9 PM");
    expect(page).toContain("Example design for Mama Put Kitchen");
    expect(html).toContain("data-placeholder");
  });

  it("shows placeholders where the listing has no rating, hours or photo", () => {
    const html = renderToStaticMarkup(
      <MockupPage kind="example" content={content} facts={facts({ rating: null, reviewCount: null, hours: null, phone: null, address: null })} />,
    );
    const page = text(html);
    expect(page).not.toContain("Rated");
    expect(page).toMatch(/\[[^\]]*hours[^\]]*\]/i);
  });
});

describe("redesignMockup: a business with a website", () => {
  it("starts from the redesign preview's copy and the brand color", () => {
    const content = redesignMockup(
      {
        headline: "Fresh bakes in Leeds",
        subheadline: "Order online for collection.",
        ctaLabel: "Order now",
        services: [{ title: "Cakes", description: "For every occasion" }],
        trustLine: "",
      } as never,
      { primary: "#ff0000", accent: null },
      facts({ website: "https://example.com" }),
      "food",
    );
    expect(content.headline).toBe("Fresh bakes in Leeds");
    expect(content.services[0].title).toBe("Cakes");
    expect(content.primary).toMatch(/^#[0-9a-f]{6}$/);
    expect(isPlaceholder(content.about)).toBe(true);
  });
});

describe("ratingLine", () => {
  it("only uses the listing's numbers", () => {
    expect(ratingLine({ rating: 4.8, reviewCount: 1, ratingSource: null })).toBe("Rated 4.8 out of 5 from 1 review");
    expect(ratingLine({ rating: null, reviewCount: 10, ratingSource: "Google" })).toBeNull();
    expect(ratingLine({ rating: 0, reviewCount: null, ratingSource: null })).toBeNull();
  });
});

describe("listing facts", () => {
  it("reads hours and an https photo kept by discovery", () => {
    expect(listingHours({ hours: ["Monday: 9 AM to 5 PM", "", 3] })).toEqual(["Monday: 9 AM to 5 PM"]);
    expect(listingHours({})).toBeNull();
    expect(listingHours(null)).toBeNull();
    expect(listingPhoto({ photo: "https://lh3.example.com/p.jpg" })).toBe("https://lh3.example.com/p.jpg");
    expect(listingPhoto({ photo: "http://insecure.example.com/p.jpg" })).toBeNull();
    expect(ratingSource("google_places")).toBe("Google");
    expect(ratingSource("overpass")).toBeNull();
  });
});

describe("showsInterest and mockupStep", () => {
  it("promotes the mockup only after a reply", () => {
    expect(showsInterest({ stageKey: "contacted", stageKind: "open", log: [{ status: "sent" }] })).toBe(false);
    expect(showsInterest({ stageKey: "new", stageKind: "open", log: [] })).toBe(false);
    expect(showsInterest({ stageKey: "replied", stageKind: "open", log: [] })).toBe(true);
    expect(showsInterest({ stageKey: "proposal", stageKind: "open", log: [] })).toBe(true);
    expect(showsInterest({ stageKey: null, log: [{ status: "replied" }] })).toBe(true);
    expect(showsInterest({ stageKey: "contacted", log: [{ status: "meeting_booked" }] })).toBe(true);
    expect(showsInterest({ stageKey: "won", stageKind: "won", log: [{ status: "replied" }] })).toBe(false);
  });

  it("moves from create to share to shared", () => {
    expect(mockupStep(false, null)).toBeNull();
    expect(mockupStep(true, null)).toBe("create");
    expect(mockupStep(true, { sharedAt: null })).toBe("share");
    expect(mockupStep(true, { sharedAt: new Date() })).toBe("shared");
  });
});
