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
