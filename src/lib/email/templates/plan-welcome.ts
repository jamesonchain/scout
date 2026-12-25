import { MERCHANT_OF_RECORD } from "@/config/billing";
import type { PlanWelcome } from "@/content/plan-welcome";
import { escapeHtml } from "@/lib/html";
import { emailButton, emailLayout, type EmailContent } from "../layout";

/**
 * Sent once when a purchase goes through: welcomes the buyer to their plan,
 * says what they paid and how many credits arrived, lists what the plan
 * includes and the two best first steps. The receipt itself comes from the
 * payment provider, the merchant of record.
 */
export function planWelcomeEmail({
  firstName,
  workspaceName,
  welcome,
  amount,
  credits,
  balance,
  stepUrls,
  billingUrl,
}: {
  firstName: string | null;
  workspaceName: string;
  welcome: PlanWelcome;
  /** Already formatted, e.g. "$49.00". */
  amount: string;
  credits: number;
  /** The workspace's credits after this purchase. */
  balance: number;
  /** Absolute links for welcome.steps, in order. */
  stepUrls: [string, string];
  billingUrl: string;
}): EmailContent {
  const n = (value: number) => value.toLocaleString("en-US");
  const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
  const greeting = firstName ? `Hi ${firstName},` : "Hi,";
  const paid = `Your payment of ${amount} went through, and ${n(credits)} lead credits are now in ${workspaceName}. You have ${n(balance)} to use.`;
  const subject = welcome.title.startsWith("Welcome") ? `${welcome.title}: you're all set` : welcome.title;

  const muted = "margin:0 0 16px 0;font-size:14px;line-height:22px;color:#52525b;";
  const benefits = welcome.benefits
    .map(
      (b) => `<tr>
<td style="width:20px;padding:0 0 12px 0;vertical-align:top;font-size:14px;line-height:22px;color:#f97316;font-weight:700;">&#10003;</td>
<td style="padding:0 0 12px 8px;font-size:14px;line-height:22px;color:#52525b;"><strong style="color:#18181b;font-weight:600;">${escapeHtml(b.title)}</strong><br>${escapeHtml(b.detail)}</td>
</tr>`,
    )
    .join("\n");

  const html = emailLayout({
    preheader: `${welcome.intro} ${n(credits)} lead credits are ready.`,
    body: `<p style="margin:0 0 8px 0;font-size:12px;line-height:18px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#f97316;">Payment confirmed</p>
<h1 style="margin:0 0 12px 0;font-size:22px;line-height:30px;font-weight:600;color:#09090b;">${escapeHtml(welcome.title)}</h1>
<p style="${muted}">${escapeHtml(greeting)}</p>
<p style="${muted}">Thank you for choosing Scout. ${escapeHtml(paid)}</p>
<p style="margin:0 0 20px 0;font-size:14px;line-height:22px;color:#52525b;">${escapeHtml(welcome.intro)}</p>
<p style="margin:0 0 12px 0;font-size:14px;line-height:22px;font-weight:600;color:#18181b;">What's included</p>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 8px 0;">
${benefits}
</table>
<p style="margin:0 0 4px 0;font-size:14px;line-height:22px;font-weight:600;color:#18181b;">Where to start</p>
<p style="margin:0;font-size:14px;line-height:22px;color:#52525b;">Search a niche in any city, open the best leads and send your first pitch today. Then <a href="${escapeHtml(stepUrls[1])}" style="color:#18181b;">${escapeHtml(lowerFirst(welcome.steps[1].label))}</a>.</p>
${emailButton(stepUrls[0], welcome.steps[0].label)}
<p style="margin:0;padding:16px 0 0 0;border-top:1px solid #e4e4e7;font-size:12px;line-height:18px;color:#71717a;">${MERCHANT_OF_RECORD}, our merchant of record, emails your receipt separately. Your invoices are always in <a href="${escapeHtml(billingUrl)}" style="color:#71717a;">Settings, Billing</a>.</p>`,
    footer: "You received this email because you bought a Scout plan.",
  });

  const text = `${welcome.title}

${greeting}

Thank you for choosing Scout. ${paid}

${welcome.intro}

What's included
${welcome.benefits.map((b) => `- ${b.title}: ${b.detail}`).join("\n")}

Where to start
${welcome.steps[0].label}: ${stepUrls[0]}
${welcome.steps[1].label}: ${stepUrls[1]}

${MERCHANT_OF_RECORD}, our merchant of record, emails your receipt separately. Your invoices are always in Settings, Billing: ${billingUrl}`;
  return { subject, html, text };
}
