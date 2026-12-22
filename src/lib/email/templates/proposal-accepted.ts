import { escapeHtml } from "@/lib/html";
import { emailButton, emailLayout, type EmailContent } from "../layout";

/** Tells the freelancer a prospect accepted their proposal, with who signed and for how much. */
export function proposalAcceptedEmail({
  businessName,
  proposalTitle,
  total,
  acceptedByName,
  acceptedByEmail,
  leadUrl,
}: {
  businessName: string;
  proposalTitle: string;
  /** Already formatted, e.g. "$3,000". */
  total: string;
  acceptedByName: string;
  acceptedByEmail: string;
  leadUrl: string;
}): EmailContent {
  const subject = `${businessName} accepted your proposal for ${total}`;
  const html = emailLayout({
    preheader: `${acceptedByName} accepted "${proposalTitle}". The deal is marked won.`,
    body: `<h1 style="margin:0 0 8px 0;font-size:18px;line-height:26px;font-weight:600;">${escapeHtml(businessName)} said yes</h1>
<p style="margin:0 0 16px 0;font-size:14px;line-height:22px;color:#52525b;">${escapeHtml(acceptedByName)} (<a href="mailto:${escapeHtml(acceptedByEmail)}" style="color:#52525b;">${escapeHtml(acceptedByEmail)}</a>) accepted <strong style="color:#18181b;">${escapeHtml(proposalTitle)}</strong> for <strong style="color:#18181b;">${escapeHtml(total)}</strong>. The deal is marked won on your pipeline.</p>
<p style="margin:0;font-size:14px;line-height:22px;color:#52525b;">Reply to them to agree a start date and send your first invoice.</p>
${emailButton(leadUrl, "Open the lead")}`,
    footer: "You get this email when a prospect accepts one of your proposals.",
  });
  const text = `${businessName} accepted your proposal for ${total}.

${acceptedByName} (${acceptedByEmail}) accepted "${proposalTitle}". The deal is marked won on your pipeline.

Reply to them to agree a start date and send your first invoice.

Open the lead: ${leadUrl}`;
  return { subject, html, text };
}
