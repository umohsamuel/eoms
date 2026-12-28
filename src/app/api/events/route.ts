import type { NextRequest } from "next/server";
import { HEARTBEAT_MS } from "@/constants/live";
import { requireSession } from "@/server/http";
import { getRuntime } from "@/server/runtime";

/**
 * Live event stream (Server-Sent Events).
 *
 * `hello` opens every connection and tells the client to resynchronise,
 * `update` carries a LiveEvent, `heartbeat` proves the connection is alive, and
 * `session_expired` is sent just before the server closes an expired session's stream.
 */
export async function GET(request: NextRequest) {
  const { session, denied } = requireSession(request);
  if (denied) return denied;

  const { store, sessions } = getRuntime();
  const encoder = new TextEncoder();
  let stop = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (name: string, data: unknown) =>
        controller.enqueue(encoder.encode(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`));
      const time = () => ({ serverTime: new Date().toISOString() });

      const unsubscribe = store.subscribe((event) => send("update", event));
      const heartbeat = setInterval(() => {
        if (sessions.find(session.id).state === "active") return send("heartbeat", time());
        send("session_expired", time());
        stop();
        controller.close();
      }, HEARTBEAT_MS);

      stop = () => {
        clearInterval(heartbeat);
        unsubscribe();
      };
      request.signal.addEventListener("abort", stop);
      send("hello", { ...time(), sequence: store.currentSequence });
    },
    cancel() {
      stop();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
