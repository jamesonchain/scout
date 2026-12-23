import { escapeHtml } from "@/lib/html";
import { emailButton, emailLayout, type EmailContent } from "../layout";

/**
 * The email version of an in-app notification, for events without an email
 * of their own. The footer points to the settings where it can be turned off.
 */
export function notificationEmail({
  title,
  body,
  url,
  action = "Open in Scout",
  settingsUrl,
}: {
  title: string;
  body?: string | null;
  /** Absolute link to the page the notification is about. */
  url: string;
  action?: string;
  settingsUrl: string;
}): EmailContent {
  const html = emailLayout({
    preheader: body ?? title,
    body: `<h1 style="margin:0 0 8px 0;font-size:18px;line-height:26px;font-weight:600;">${escapeHtml(title)}</h1>
${body ? `<p style="margin:0;font-size:14px;line-height:22px;color:#52525b;">${escapeHtml(body)}</p>` : ""}
${emailButton(url, action)}`,
    footer: `You get this email because it is turned on in <a href="${escapeHtml(settingsUrl)}" style="color:#71717a;">notification settings</a>.`,
  });
  const text = [title, body, `${action}: ${url}`, `Change which emails you get: ${settingsUrl}`]
    .filter(Boolean)
    .join("\n\n");
  return { subject: title, html, text };
}
