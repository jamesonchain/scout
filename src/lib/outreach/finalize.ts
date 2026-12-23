/** Added to every draft so each email offers the prospect an easy way out. */
export const OPT_OUT_LINE = "P.S. Not interested? Just reply \"no thanks\" and I won't email again.";

const REPORT_LINK = /\{\{\s*report[_ ]?link\s*\}\}|\[\s*report link\s*\]/gi;
const SENDER_NAME = /\{\{\s*sender[_ ]?name\s*\}\}|\[\s*your name\s*\]/gi;
const GREETING_PLACEHOLDER = /^(hi|hello|hey|dear)\s+(\{\{[^}]*\}\}|\[[^\]]*\])/im;
const ANY_PLACEHOLDER = /\{\{[^}]*\}\}|\[(?:first name|name|business name|company)\]/gi;

/**
 * The sender's business details under the name: the business name when it
 * differs from the sender's, then the postal address, one line each.
 */
export function senderFooter(values: { senderName: string; businessName?: string | null; address?: string | null }): string {
  const lines = [
    values.businessName && values.businessName.trim() !== values.senderName.trim() ? values.businessName.trim() : null,
    ...(values.address ?? "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  ].filter((line): line is string => Boolean(line));
  return lines.join("\n");
}

/**
 * Turns a model-written body into a ready-to-send email: fills the report
 * link and sender name with exact values (adding them if the model left
 * them out), removes a stray subject line or unknown placeholders, tidies
 * whitespace, adds the sender's business details and the opt-out line.
 * With no report (a business with no website), any link placeholder is dropped.
 */
export function finalizeDraftBody(
  raw: string,
  values: { reportUrl: string | null; senderName: string; businessName?: string | null; address?: string | null },
): string {
  let text = raw.replace(/\r\n?/g, "\n").replace(/^\s*subject:.*\n+/i, "");

  if (values.reportUrl) {
    const withLink = text.replace(REPORT_LINK, values.reportUrl);
    const hasLink = withLink !== text;
    text = withLink;
    if (!hasLink && !text.includes(values.reportUrl)) {
      text = insertBeforeSignOff(text, `Here's the full audit: ${values.reportUrl}`);
    }
  } else {
    text = text.replace(new RegExp(`^.*(?:${REPORT_LINK.source}).*$\\n?`, "gim"), "");
  }

  const withSender = text.replace(SENDER_NAME, values.senderName);
  const hasSender = withSender !== text;
  text = withSender;
  if (!hasSender && !text.trimEnd().endsWith(values.senderName)) {
    text = `${text.trimEnd()}\n\n${values.senderName}`;
  }

  text = text.replace(GREETING_PLACEHOLDER, (_, word: string) => `${word} there`).replace(ANY_PLACEHOLDER, "");

  text = text
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, "").replace(/ {2,}/g, " "))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const footer = senderFooter(values);
  return `${text}${footer ? `\n${footer}` : ""}\n\n${OPT_OUT_LINE}`;
}

const SIGN_OFF = /\n\n(best|thanks|cheers|regards|kind regards|warm regards|all the best|talk soon|thank you)[,.!]?\s*\n/i;

/** Puts a paragraph before the sign-off when there is one, else at the end. */
function insertBeforeSignOff(text: string, paragraph: string): string {
  const match = SIGN_OFF.exec(text);
  if (!match) return `${text.trimEnd()}\n\n${paragraph}`;
  return `${text.slice(0, match.index)}\n\n${paragraph}${text.slice(match.index)}`;
}
