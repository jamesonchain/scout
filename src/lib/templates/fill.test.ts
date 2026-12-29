import { describe, expect, it } from "vitest";
import { fillTemplate, fillToFit } from "./fill";

describe("fillTemplate", () => {
  it("fills every known token", () => {
    expect(fillTemplate("Hi {business} team in {city}.", { business: "Bright Smile", city: "Leeds" })).toEqual({
      text: "Hi Bright Smile team in Leeds.",
      missing: [],
    });
  });

  it("lets optional values vanish without leaving gaps", () => {
    const { text } = fillTemplate("Found your business{with_reviews}, but no website.", { with_reviews: "" });
    expect(text).toBe("Found your business, but no website.");
  });

  it("keeps a value's own leading space", () => {
    const { text } = fillTemplate("Found your business{with_reviews}, but no website.", { with_reviews: " with strong reviews" });
    expect(text).toBe("Found your business with strong reviews, but no website.");
  });

  it("drops a paragraph whose required value is blank and reports it", () => {
    const filled = fillTemplate("Hello.\n\nOne thing stood out: {issue_1}.\n\nThanks.", { issue_1: null });
    expect(filled.text).toBe("Hello.\n\nThanks.");
    expect(filled.missing).toEqual(["issue_1"]);
  });

  it("cleans a sign off when optional lines are blank", () => {
    const signOff = "Best regards,\n{sender_name}\n{studio_name} · {portfolio_link}\n{signature}";
    expect(fillTemplate(signOff, { sender_name: "Ada", studio_name: "Pixel Co" }).text).toBe("Best regards,\nAda\nPixel Co");
    expect(fillTemplate(signOff, { sender_name: "Ada", portfolio_link: "https://ada.dev" }).text).toBe(
      "Best regards,\nAda\nhttps://ada.dev",
    );
  });

  it("keeps unknown tokens so typos show in the preview", () => {
    expect(fillTemplate("Hi {busines}", {}).text).toBe("Hi {busines}");
  });

  it("treats whitespace-only values as blank", () => {
    expect(fillTemplate("Hi {city}", { city: "  " })).toEqual({ text: "", missing: ["city"] });
  });

  it("keeps blank lines the writer typed inside a paragraph out of the result", () => {
    expect(fillTemplate("A\n\n\n\nB", {}).text).toBe("A\n\nB");
  });
});

describe("fillToFit", () => {
  const template = "{greeting}! {intro}. {message_pitch}";
  const values = { greeting: "Hi", intro: "I'm Ada, a web designer here in Lagos", message_pitch: "I found Bella Salon on Google Maps." };

  it("keeps the full values when they fit", () => {
    expect(fillToFit(template, values, [{ intro: "I'm Ada" }], 300).text).toBe(
      "Hi! I'm Ada, a web designer here in Lagos. I found Bella Salon on Google Maps.",
    );
  });

  it("falls back to shorter values, in order, until the text fits", () => {
    const shorter = [{ intro: "I'm Ada, a web designer" }, { intro: "I'm Ada, a web designer", message_pitch: "I found Bella Salon." }];
    expect(fillToFit(template, values, shorter, 60).text).toBe("Hi! I'm Ada, a web designer. I found Bella Salon.");
    expect(fillToFit(template, values, shorter, 70).text).toBe("Hi! I'm Ada, a web designer. I found Bella Salon on Google Maps.");
  });
});
