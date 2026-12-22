import { escapeHtml } from "@/lib/html";
import { emailButton, emailLayout, type EmailContent } from "../layout";

/** Tells the freelancer that a prospect just opened their audit report. */
export function reportOpenedEmail({
  businessName,
  leadUrl,
  reportUrl,
}: {
  businessName: string;
  /** The lead in Scout, to follow up from. */
  leadUrl: string;
  reportUrl: string;
}): EmailContent {
  const subject = `${businessName} just opened your audit report`;
  const html = emailLayout({
    preheader: "Now is a good time to follow up while the report is fresh.",
    body: `<h1 style="margin:0 0 8px 0;font-size:18px;line-height:26px;font-weight:600;">${escapeHtml(businessName)} opened your report</h1>
<p style="margin:0;font-size:14px;line-height:22px;color:#52525b;">Someone at ${escapeHtml(businessName)} is reading the website audit you sent. A short, friendly follow up in the next day is the best time to book a call.</p>
${emailButton(leadUrl, "Open the lead")}
<p style="margin:0;font-size:12px;line-height:18px;color:#71717a;">The report: <a href="${escapeHtml(reportUrl)}" style="color:#71717a;">${escapeHtml(reportUrl)}</a></p>`,
    footer: "You get this email the first time each report is opened.",
  });
  const text = `${businessName} just opened your audit report.

A short follow up in the next day is the best time to book a call.

Open the lead: ${leadUrl}
The report: ${reportUrl}

You get this email the first time each report is opened.`;
  return { subject, html, text };
}
