import { describe, expect, it } from "vitest";
import { POLITE_OPT_OUT } from "@/config/templates";
import { SMS_STOP_LINE, smsNeedsStop, smsText } from "./sms-opt-out";

const whatsapp = `Good morning! I'm Ada, a web designer. I found Bella Salon on Google Maps. ${POLITE_OPT_OUT.friendly}`;

describe("SMS opt out", () => {
  it("asks for a STOP line only where text message rules require it", () => {
    for (const country of ["US", "us", "CA", "GB", "AU", "NZ"]) expect(smsNeedsStop(country), country).toBe(true);
    for (const country of ["NG", "DE", "IN", null, undefined, ""]) expect(smsNeedsStop(country), String(country)).toBe(false);
  });

  it("swaps the polite line for STOP in a US text", () => {
    const text = smsText(whatsapp, "US");
    expect(text).toContain(SMS_STOP_LINE);
    expect(text).not.toContain(POLITE_OPT_OUT.friendly);
    expect(smsText(`Good morning. ${POLITE_OPT_OUT.formal}`, "CA")).toBe(`Good morning. ${SMS_STOP_LINE}`);
  });

  it("keeps the human line in a Nigerian text", () => {
    expect(smsText(whatsapp, "NG")).toBe(whatsapp);
  });

  it("adds the line to the person's own words, once", () => {
    expect(smsText("Hi, quick question about your site.", "US")).toBe(`Hi, quick question about your site. ${SMS_STOP_LINE}`);
    expect(smsText("Hi. Reply STOP to unsubscribe.", "US")).toBe("Hi. Reply STOP to unsubscribe.");
  });
});
