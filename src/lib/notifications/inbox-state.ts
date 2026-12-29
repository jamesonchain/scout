/** The shape the bell keeps on the client; matches the server's Inbox. */
export type InboxState = {
  unread: number;
  items: { id: string; read: boolean }[];
};

/** "3", or "9+" when there are more than fit in the badge. Empty when none. */
export function unreadBadge(count: number): string {
  if (count <= 0) return "";
  return count > 9 ? "9+" : String(count);
}

/** Marks one item read, for an optimistic update. Unknown or read items change nothing. */
export function withItemRead<T extends InboxState>(inbox: T, id: string): T {
  const item = inbox.items.find((entry) => entry.id === id);
  if (!item || item.read) return inbox;
  return {
    ...inbox,
    unread: Math.max(0, inbox.unread - 1),
    items: inbox.items.map((entry) => (entry.id === id ? { ...entry, read: true } : entry)),
  };
}

/** Marks everything read, for an optimistic update. */
export function withAllRead<T extends InboxState>(inbox: T): T {
  return { ...inbox, unread: 0, items: inbox.items.map((entry) => (entry.read ? entry : { ...entry, read: true })) };
}

/**
 * Unread items in `next` that `previous` did not have, of the given types:
 * what arrived since the bell last looked, for a toast. Oldest first, so
 * toasts stack in the order things happened.
 */
export function newlyArrived<T extends { id: string; read: boolean; type: string }>(
  previous: { items: { id: string }[] },
  next: { items: T[] },
  types: readonly string[],
): T[] {
  const seen = new Set(previous.items.map((item) => item.id));
  return next.items.filter((item) => !item.read && !seen.has(item.id) && types.includes(item.type)).reverse();
}
