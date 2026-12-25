type Email = { to: string | null; subject: string; body: string };

/** Gmail's web compose window with the draft filled in, for people who use Gmail in the browser. */
export function gmailComposeUrl({ to, subject, body }: Email): string {
  const params = new URLSearchParams({ view: "cm", fs: "1", su: subject, body });
  if (to) params.set("to", to.trim());
  return `https://mail.google.com/mail/?${params.toString()}`;
}

/** Outlook on the web's compose window (work, school and personal accounts) with the draft filled in. */
export function outlookComposeUrl({ to, subject, body }: Email): string {
  const params = new URLSearchParams({ subject, body });
  if (to) params.set("to", to.trim());
  return `https://outlook.office.com/mail/deeplink/compose?${params.toString()}`;
}

/** WhatsApp's click to chat link: opens a chat with the number, the message typed but not sent. */
export function whatsappChatUrl(number: string, message: string): string | null {
  const digits = number.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * The first email trimmed for a chat app: the opt-out P.S. and the postal
 * footer belong in email, so the message stops at the sender's name.
 */
export function chatMessage(body: string, senderName: string | null): string {
  let text = body.replace(/\n+P\.S\.[^\n]*$/i, "").trimEnd();
  if (senderName) {
    const at = text.lastIndexOf(`\n${senderName}`);
    if (at !== -1) text = text.slice(0, at + senderName.length + 1);
  }
  return text.trim();
}

/** WhatsApp click to chat: wa.me wants the country code and digits only, no plus. */
export function whatsappUrl(international: string, message: string): string {
  return `https://wa.me/${international.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

/**
 * Starts a call on phones; desktop apps like FaceTime or Teams pick it up too.
 * Takes an international number, or a local one when the country is unknown
 * (it then dials like the number was typed in), keeping only digits and a leading plus.
 */
export function telUrl(number: string): string {
  const trimmed = number.trim();
  return `tel:${trimmed.startsWith("+") ? "+" : ""}${trimmed.replace(/\D/g, "")}`;
}

/**
 * Directions to the business in Google Maps, from wherever the person is:
 * opens the Maps app on phones and the website elsewhere. Searches the
 * name with the address, which lands on the business itself rather than
 * the building.
 */
export function directionsUrl({ name, address }: { name: string; address: string }): string {
  const destination = [name.trim(), address.trim()].filter(Boolean).join(", ");
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

/**
 * Opens a chat with the business's page, the same as its Message button:
 * ig.me for an Instagram account, m.me for a Facebook page (by its name, or
 * the number in /p/Name-123/ and profile.php?id= links). Falls back to the
 * page itself when the link names no account.
 */
export function socialMessageUrl(network: "instagram" | "facebook", pageUrl: string): string {
  let url: URL;
  try {
    url = new URL(pageUrl);
  } catch {
    return pageUrl;
  }
  const parts = url.pathname.split("/").filter(Boolean);
  if (network === "instagram") {
    const user = parts[0];
    return user && /^[\w.]+$/.test(user) && !["p", "reel", "explore", "stories"].includes(user) ? `https://ig.me/m/${user}` : pageUrl;
  }
  const id = url.searchParams.get("id");
  if (parts[0] === "profile.php" && id && /^\d+$/.test(id)) return `https://m.me/${id}`;
  if (parts[0] === "p" && parts[1]) {
    const number = parts[1].match(/-(\d{6,})$/)?.[1];
    return number ? `https://m.me/${number}` : pageUrl;
  }
  if (parts[0] === "pages") {
    const number = parts.find((p) => /^\d{6,}$/.test(p));
    return number ? `https://m.me/${number}` : pageUrl;
  }
  const page = parts[0];
  return page && /^[\w.-]+$/.test(page) ? `https://m.me/${page}` : pageUrl;
}
