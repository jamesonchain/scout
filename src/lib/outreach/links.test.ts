import { describe, expect, it } from "vitest";
import { chatMessage, directionsUrl, gmailComposeUrl, outlookComposeUrl, telUrl, whatsappChatUrl } from "./links";

const email = { to: "hello@acme.com", subject: "Your site on phones", body: "Hi there,\n\nLine one & two.\n\nErin" };

describe("compose links", () => {
  it("opens Gmail's web composer with everything filled in", () => {
    const url = new URL(gmailComposeUrl(email));
    expect(url.origin + url.pathname).toBe("https://mail.google.com/mail/");
    expect(Object.fromEntries(url.searchParams)).toEqual({ view: "cm", fs: "1", to: "hello@acme.com", su: email.subject, body: email.body });
  });

  it("opens Outlook on the web's composer", () => {
    const url = new URL(outlookComposeUrl(email));
    expect(url.origin + url.pathname).toBe("https://outlook.office.com/mail/deeplink/compose");
    expect(url.searchParams.get("to")).toBe("hello@acme.com");
    expect(url.searchParams.get("body")).toBe(email.body);
  });

  it("leaves the recipient empty when none was found", () => {
    expect(new URL(gmailComposeUrl({ ...email, to: null })).searchParams.has("to")).toBe(false);
    expect(new URL(outlookComposeUrl({ ...email, to: null })).searchParams.has("to")).toBe(false);
  });
});

describe("whatsappChatUrl", () => {
  it("uses the number's digits and prefills the message", () => {
    expect(whatsappChatUrl("+234 801 234 5678", "Hi & hello")).toBe("https://wa.me/2348012345678?text=Hi%20%26%20hello");
  });

  it("refuses numbers that cannot be real", () => {
    expect(whatsappChatUrl("123", "x")).toBeNull();
  });
});

describe("chatMessage", () => {
  it("drops the email footer and opt out", () => {
    const body = "Hi there,\n\nYour site is slow.\n\nThanks,\nErin Lee\nPixel Studio\n12 Mill Lane\n\nP.S. Not interested? Just reply \"no thanks\" and I won't email again.";
    expect(chatMessage(body, "Erin Lee")).toBe("Hi there,\n\nYour site is slow.\n\nThanks,\nErin Lee");
  });
});

describe("directionsUrl", () => {
  it("asks Google Maps for directions to the business by name and address", () => {
    const url = new URL(directionsUrl({ name: "Hearth & Loaf", address: "12 King St, Manchester M2 4WU" }));
    expect(url.origin + url.pathname).toBe("https://www.google.com/maps/dir/");
    expect(Object.fromEntries(url.searchParams)).toEqual({ api: "1", destination: "Hearth & Loaf, 12 King St, Manchester M2 4WU" });
  });
});

describe("telUrl", () => {
  it("keeps the plus and digits of an international number", () => {
    expect(telUrl("+44 161 496 0000")).toBe("tel:+441614960000");
  });

  it("dials a local number when the country is unknown", () => {
    expect(telUrl("(971) 313-0793")).toBe("tel:9713130793");
  });
});
