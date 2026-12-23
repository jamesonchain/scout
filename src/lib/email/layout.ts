import { siteConfig } from "@/config/site";
import { escapeHtml } from "@/lib/html";
import { absoluteUrl } from "@/lib/seo/absolute-url";

/** The full logo, served from the site's public folder (built by `pnpm brand:icons`). */
export const EMAIL_LOGO_PATH = "/brand/scout-logo-email.png";

export type EmailContent = { subject: string; html: string; text: string };

/**
 * Shared transactional email shell: table layout and inline styles so it
 * renders in every client, including Outlook and Gmail.
 */
export function emailLayout({
  preheader,
  body,
  footer = "You received this email because of activity on your Scout account.",
}: {
  preheader: string;
  body: string;
  footer?: string;
}): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>Scout</title>
</head>
<body style="margin:0;padding:0;background:#fafafa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#18181b;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fafafa;padding:40px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;">
<tr><td style="padding:0 0 24px 0;">
<img src="${escapeHtml(absoluteUrl(EMAIL_LOGO_PATH))}" width="89" height="24" alt="Scout" style="display:block;width:89px;height:24px;border:0;outline:none;text-decoration:none;font-size:18px;font-weight:700;color:#09090b;">
</td></tr>
<tr><td style="background:#ffffff;border:1px solid #e4e4e7;border-radius:10px;padding:32px;">
${body}
</td></tr>
<tr><td style="padding:24px 4px 0 4px;font-size:12px;line-height:18px;color:#71717a;">
${escapeHtml(footer)}<br>
Need help? Write to <a href="mailto:${escapeHtml(siteConfig.supportEmail)}" style="color:#71717a;">${escapeHtml(siteConfig.supportEmail)}</a>.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

/** Adds the support line to a plain text email, once. */
export function withSupportLine(text: string): string {
  const line = `Need help? Write to ${siteConfig.supportEmail}.`;
  return text.includes(line) ? text : `${text.trimEnd()}\n\n${line}\n`;
}

/** Primary call-to-action button for emails. */
export function emailButton(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;"><tr>
<td style="background:#18181b;border-radius:6px;">
<a href="${escapeHtml(href)}" style="display:inline-block;padding:10px 16px;font-size:14px;font-weight:500;color:#ffffff;text-decoration:none;">${escapeHtml(label)}</a>
</td></tr></table>`;
}
