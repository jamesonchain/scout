import { describe, expect, it, vi } from "vitest";
import type { ChannelSettings } from "@/config/notifications";
import { deliverNotification, type NotificationRow, type NotifyDeps, type NotifyInput } from "./deliver";

const people = {
  u_ana: "ana@example.com",
  u_ben: "ben@example.com",
  u_cy: null,
} as Record<string, string | null>;

function fakeDeps(saved: Record<string, Partial<ChannelSettings>> = {}) {
  const rows: NotificationRow[] = [];
  const seenKeys = new Set<string>();
  const deps = {
    appUrl: "https://scout.test",
    loadRecipients: vi.fn(async (ids: string[]) => ids.map((userId) => ({ userId, email: people[userId] ?? null }))),
    loadPreferences: vi.fn(async () => new Map(Object.entries(saved))),
    record: vi.fn(async (batch: NotificationRow[]) => {
      const recorded = new Set<string>();
      for (const row of batch) {
        const key = row.dedupeKey ? `${row.userId}:${row.dedupeKey}` : null;
        if (key && seenKeys.has(key)) continue;
        if (key) seenKeys.add(key);
        rows.push(row);
        recorded.add(row.userId);
      }
      return recorded;
    }),
    push: vi.fn(async (..._args: Parameters<NotifyDeps["push"]>) => 1),
    email: vi.fn(async (..._args: Parameters<NotifyDeps["email"]>) => ({ id: "em_1" })),
    onError: vi.fn(),
  } satisfies NotifyDeps;
  return { deps, rows };
}

const base: NotifyInput = {
  type: "report_opened",
  workspaceId: "ws_1",
  userIds: ["u_ana"],
  title: "Toothbar opened your report",
  body: "Follow up while it is fresh.",
  href: "/leads/lead_1",
};

describe("deliverNotification", () => {
  it("records an in-app row, pushes and emails with the default channels", async () => {
    const { deps, rows } = fakeDeps();
    await deliverNotification(base, deps);
    expect(rows).toEqual([
      expect.objectContaining({ userId: "u_ana", type: "report_opened", href: "/leads/lead_1", showInApp: true }),
    ]);
    expect(deps.push).toHaveBeenCalledWith("u_ana", {
      title: "Toothbar opened your report",
      body: "Follow up while it is fresh.",
      url: "/leads/lead_1",
      tag: "report_opened",
    });
    expect(deps.email).toHaveBeenCalledWith(expect.objectContaining({ to: "ana@example.com", tag: "report_opened" }));
  });

  it("uses the generic email with an absolute link when no email is given", async () => {
    const { deps } = fakeDeps();
    await deliverNotification(base, deps);
    const { content } = deps.email.mock.calls[0]![0];
    expect(content.subject).toBe("Toothbar opened your report");
    expect(content.text).toContain("https://scout.test/leads/lead_1");
    expect(content.text).toContain("https://scout.test/settings/notifications");
  });

  it("uses a purpose-made email and a per-recipient idempotency key", async () => {
    const { deps } = fakeDeps();
    const build = vi.fn(() => ({ subject: "Custom", html: "<p>x</p>", text: "x" }));
    await deliverNotification({ ...base, email: { build, idempotencyKey: "report-opened:rep_1", replyTo: "s@x.com" } }, deps);
    expect(build).toHaveBeenCalledWith({ userId: "u_ana", address: "ana@example.com" });
    expect(deps.email).toHaveBeenCalledWith(
      expect.objectContaining({
        content: { subject: "Custom", html: "<p>x</p>", text: "x" },
        idempotencyKey: "report-opened:rep_1:u_ana",
        replyTo: "s@x.com",
      }),
    );
  });

  it("skips channels the user turned off", async () => {
    const { deps, rows } = fakeDeps({ u_ana: { push: false, email: false } });
    await deliverNotification(base, deps);
    expect(rows).toHaveLength(1);
    expect(deps.push).not.toHaveBeenCalled();
    expect(deps.email).not.toHaveBeenCalled();
  });

  it("records a hidden row when in-app is off, so push still dedupes", async () => {
    const { deps, rows } = fakeDeps({ u_ana: { inApp: false } });
    await deliverNotification({ ...base, dedupeKey: "k1" }, deps);
    await deliverNotification({ ...base, dedupeKey: "k1" }, deps);
    expect(rows).toEqual([expect.objectContaining({ showInApp: false })]);
    expect(deps.push).toHaveBeenCalledTimes(1);
  });

  it("does nothing for a user with every channel off", async () => {
    const { deps, rows } = fakeDeps({ u_ana: { inApp: false, push: false, email: false } });
    expect(await deliverNotification(base, deps)).toEqual([]);
    expect(rows).toEqual([]);
    expect(deps.record).not.toHaveBeenCalled();
  });

  it("never notifies the same user twice for one dedupe key", async () => {
    const { deps, rows } = fakeDeps();
    await deliverNotification({ ...base, dedupeKey: "credits-low:ws_1:2026-12-23" }, deps);
    await deliverNotification({ ...base, dedupeKey: "credits-low:ws_1:2026-12-23" }, deps);
    expect(rows).toHaveLength(1);
    expect(deps.push).toHaveBeenCalledTimes(1);
    expect(deps.email).toHaveBeenCalledTimes(1);
  });

  it("reaches every recipient once and skips email for those without an address", async () => {
    const { deps, rows } = fakeDeps();
    await deliverNotification({ ...base, userIds: ["u_ana", "u_ben", "u_cy", "u_ana"] }, deps);
    expect(rows.map((row) => row.userId)).toEqual(["u_ana", "u_ben", "u_cy"]);
    expect(deps.push).toHaveBeenCalledTimes(3);
    expect(deps.email.mock.calls.map((call) => call[0].to)).toEqual([
      "ana@example.com",
      "ben@example.com",
    ]);
  });

  it("keeps going when one push or email fails", async () => {
    const { deps } = fakeDeps();
    deps.push.mockRejectedValueOnce(new Error("push down"));
    deps.email.mockRejectedValueOnce(new Error("resend down"));
    await deliverNotification({ ...base, userIds: ["u_ana", "u_ben"] }, deps);
    expect(deps.onError).toHaveBeenCalledTimes(2);
    expect(deps.push).toHaveBeenCalledTimes(2);
    expect(deps.email).toHaveBeenCalledTimes(2);
  });

  it("does nothing without recipients", async () => {
    const { deps } = fakeDeps();
    expect(await deliverNotification({ ...base, userIds: [] }, deps)).toEqual([]);
    expect(deps.loadRecipients).not.toHaveBeenCalled();
  });
});
