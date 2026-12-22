import { escapeHtml } from "@/lib/html";
import { emailButton, emailLayout, type EmailContent } from "../layout";

/** Sign in email with a one-time magic link. */
export function magicLinkEmail({
  url,
  expiresInMinutes,
}: {
  url: string;
  expiresInMinutes: number;
}): EmailContent {
  const subject = "Your Scout sign in link";
  const html = emailLayout({
    preheader: `Sign in to Scout. This link expires in ${expiresInMinutes} minutes.`,
    body: `<h1 style="margin:0 0 8px 0;font-size:18px;line-height:26px;font-weight:600;">Sign in to Scout</h1>
<p style="margin:0;font-size:14px;line-height:22px;color:#52525b;">Click the button below to sign in. The link works once and expires in ${expiresInMinutes} minutes.</p>
${emailButton(url, "Sign in to Scout")}
<p style="margin:0 0 8px 0;font-size:12px;line-height:18px;color:#71717a;">Or paste this link into your browser:</p>
<p style="margin:0;font-size:12px;line-height:18px;word-break:break-all;"><a href="${escapeHtml(url)}" style="color:#c2410c;">${escapeHtml(url)}</a></p>`,
    footer: "If you didn't ask to sign in, you can ignore this email. Nobody can sign in without this link.",
  });
  const text = `Sign in to Scout

Open this link to sign in. It works once and expires in ${expiresInMinutes} minutes:

${url}

If you didn't ask to sign in, you can ignore this email.`;
  return { subject, html, text };
}
