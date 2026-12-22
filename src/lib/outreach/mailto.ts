/**
 * A mailto: link that opens the user's own mail client with the draft
 * filled in. Line breaks are sent as CRLF, which every client keeps.
 * Scout never sends the email itself.
 */
export function buildMailto({ to, subject, body }: { to: string | null; subject: string; body: string }): string {
  const params = [
    `subject=${encodeURIComponent(subject)}`,
    `body=${encodeURIComponent(body.replace(/\r?\n/g, "\r\n"))}`,
  ].join("&");
  const recipient = to ? encodeURIComponent(to.trim()).replace(/%40/g, "@") : "";
  return `mailto:${recipient}?${params}`;
}
