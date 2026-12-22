import { type SearchSnapshot, isTerminal, sameSnapshot } from "@/lib/search-progress";
import { getSession } from "@/server/auth/session";
import { getSearchSnapshotForUser } from "@/server/searches/queries";

// Long lived stream; the browser reconnects if it ends early.
export const maxDuration = 300;

const POLL_MS = 1000;
const MAX_STREAM_MS = 280_000;

const encoder = new TextEncoder();
const frame = (event: string, data: unknown) => encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

/**
 * Streams a search's progress as server sent events. Sends a `progress`
 * event whenever the row changes and closes after the search finishes.
 */
export async function GET(request: Request, { params }: RouteContext<"/api/searches/[id]/events">) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });

  const first = await getSearchSnapshotForUser(session.user.id, id);
  if (!first) return new Response("Not found", { status: 404 });

  const userId = session.user.id;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let last: SearchSnapshot | null = null;
      const startedAt = Date.now();
      const send = (snapshot: SearchSnapshot) => {
        if (sameSnapshot(last, snapshot)) return;
        last = snapshot;
        controller.enqueue(frame("progress", snapshot));
      };

      try {
        send(first);
        while (!isTerminal(last!.status) && !request.signal.aborted && Date.now() - startedAt < MAX_STREAM_MS) {
          await new Promise((resolve) => setTimeout(resolve, POLL_MS));
          const next = await getSearchSnapshotForUser(userId, id);
          if (!next) break;
          send(next);
        }
      } catch (error) {
        console.error("Search progress stream failed", id, error);
      } finally {
        if (!request.signal.aborted) controller.enqueue(frame("end", { reason: "closed" }));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
