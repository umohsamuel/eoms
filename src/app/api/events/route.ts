import { HEARTBEAT_MS } from "@/constants/live";
import { withSession } from "@/server/route";
import { getRuntime } from "@/server/runtime";
import type { Session } from "@/server/sessions";

/**
 * Live event stream (Server-Sent Events).
 *
 * `hello` opens every connection, returns when the mock data jumped, and tells the client to resynchronise,
 * `update` carries a LiveEvent, `heartbeat` proves the connection is alive, and
 * `session_expired` is sent just before the server closes an expired session's stream.
 */
export const GET = withSession(
  ({ request, session }) =>
    new Response(eventStream(session, request.signal), {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-store, no-transform",
        "X-Accel-Buffering": "no",
      },
    }),
  { latency: 0 },
);

function eventStream(session: Session, signal: AbortSignal): ReadableStream<Uint8Array> {
  const { store, sessions, world } = getRuntime();
  const encoder = new TextEncoder();
  let generation = world?.generation;
  let stop = () => {};

  return new ReadableStream({
    start(controller) {
      const send = (name: string, data: unknown) =>
        controller.enqueue(encoder.encode(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`));
      const time = () => ({ serverTime: new Date().toISOString() });

      const unsubscribe = store.subscribe((event) => send("update", event));
      const heartbeat = setInterval(() => {
        if (sessions.isActive(session)) {
          if (world?.generation === generation) return send("heartbeat", time());
          generation = world?.generation;
          return send("hello", { ...time(), sequence: store.currentSequence });
        }
        send("session_expired", time());
        stop();
        controller.close();
      }, HEARTBEAT_MS);

      stop = () => {
        clearInterval(heartbeat);
        unsubscribe();
      };
      signal.addEventListener("abort", stop);
      send("hello", { ...time(), sequence: store.currentSequence });
    },
    cancel() {
      stop();
    },
  });
}
