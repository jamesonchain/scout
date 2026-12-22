import { escapeHtml } from "@/lib/html";
import { INVITE_TTL_DAYS } from "@/lib/invites";
import { emailButton, emailLayout, type EmailContent } from "../layout";

/** Invitation to join a workspace. */
export function inviteEmail({
  inviterName,
  workspaceName,
  url,
}: {
  inviterName: string;
  workspaceName: string;
  url: string;
}): EmailContent {
  const subject = `${inviterName} invited you to ${workspaceName} on Scout`;
  const html = emailLayout({
    preheader: `Join ${workspaceName} on Scout. The invite expires in ${INVITE_TTL_DAYS} days.`,
    body: `<h1 style="margin:0 0 8px 0;font-size:18px;line-height:26px;font-weight:600;">Join ${escapeHtml(workspaceName)}</h1>
<p style="margin:0;font-size:14px;line-height:22px;color:#52525b;">${escapeHtml(inviterName)} invited you to work on leads, reports and deals together in Scout.</p>
${emailButton(url, "Accept invite")}
<p style="margin:0;font-size:12px;line-height:18px;color:#71717a;">The invite expires in ${INVITE_TTL_DAYS} days and only works for this email address.</p>`,
    footer: "If you weren't expecting this invite, you can ignore this email.",
  });
  const text = `${inviterName} invited you to ${workspaceName} on Scout.

Accept the invite (expires in ${INVITE_TTL_DAYS} days):
${url}

If you weren't expecting this invite, you can ignore this email.`;
  return { subject, html, text };
}
