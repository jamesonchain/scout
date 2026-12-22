import { escapeHtml } from "@/lib/html";
import { emailButton, emailLayout, type EmailContent } from "../layout";

export type ReminderItem = {
  dealTitle: string;
  nextStep: string | null;
  /** "Today" or "Overdue since Dec 20". */
  due: string;
  leadUrl: string;
};

/**
 * One email a day listing every deal whose next step is due, so a busy
 * pipeline never means a flood of reminders.
 */
export function dealReminderEmail({ items, pipelineUrl }: { items: ReminderItem[]; pipelineUrl: string }): EmailContent {
  const count = items.length;
  const subject =
    count === 1
      ? `Next step due: ${items[0].dealTitle}`
      : `${count} next steps due on your pipeline`;

  const rows = items
    .map(
      (item) => `<tr>
<td style="padding:12px 0;border-top:1px solid #e4e4e7;">
<a href="${escapeHtml(item.leadUrl)}" style="font-size:14px;line-height:20px;font-weight:600;color:#18181b;text-decoration:none;">${escapeHtml(item.dealTitle)}</a>
<div style="font-size:13px;line-height:20px;color:#52525b;">${escapeHtml(item.nextStep ?? "No next step written")}</div>
</td>
<td style="padding:12px 0 12px 16px;border-top:1px solid #e4e4e7;text-align:right;white-space:nowrap;font-size:12px;color:${item.due === "Today" ? "#b45309" : "#dc2626"};">${escapeHtml(item.due)}</td>
</tr>`,
    )
    .join("");

  const html = emailLayout({
    preheader: count === 1 ? (items[0].nextStep ?? "A deal needs your attention today.") : "Some deals need your attention today.",
    body: `<h1 style="margin:0 0 8px 0;font-size:18px;line-height:26px;font-weight:600;">${count === 1 ? "A next step is due" : `${count} next steps are due`}</h1>
<p style="margin:0 0 16px 0;font-size:14px;line-height:22px;color:#52525b;">Following up on time is what turns an opened report into a booked call.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${rows}</table>
${emailButton(pipelineUrl, "Open the pipeline")}`,
    footer: "You get this email on the day a deal's next step is due. Change or clear the date on the deal to stop it.",
  });

  const text = `${count === 1 ? "A next step is due" : `${count} next steps are due`}

${items.map((item) => `- ${item.dealTitle} (${item.due}): ${item.nextStep ?? "No next step written"}\n  ${item.leadUrl}`).join("\n")}

Open the pipeline: ${pipelineUrl}`;

  return { subject, html, text };
}
