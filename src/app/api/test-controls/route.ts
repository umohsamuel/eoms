import type { NextRequest } from "next/server";
import { z } from "zod";
import { REQUEST_STATUSES } from "@/constants/requests";
import { liveEventSchema } from "@/schemas/live-event";
import { env } from "@/server/env";
import { apiError, json } from "@/server/http";
import { getRuntime } from "@/server/runtime";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reset") }),
  z.object({ action: z.literal("tick"), count: z.number().int().min(1).max(500) }),
  z.object({ action: z.literal("expire-sessions") }),
  z.object({
    action: z.literal("set-status"),
    id: z.string(),
    status: z.enum(REQUEST_STATUSES),
  }),
  z.object({ action: z.literal("broadcast"), event: liveEventSchema }),
]);

/** Lets browser tests drive the simulator. Does not exist unless E2E_TEST_CONTROLS=1. */
export async function POST(request: NextRequest) {
  if (!env.testControlsEnabled) return apiError(404, "not_found", "Not found.");

  const body = actionSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return apiError(400, "invalid_body", "Unknown test action.");

  const { store, simulator, sessions } = getRuntime();
  switch (body.data.action) {
    case "reset":
      simulator.reset();
      store.reset();
      break;
    case "tick":
      for (let i = 0; i < body.data.count; i += 1) simulator.tick();
      break;
    case "expire-sessions":
      sessions.expireAll();
      break;
    case "set-status":
      store.updateRequest(body.data.id, { status: body.data.status });
      break;
    case "broadcast":
      store.broadcast(body.data.event);
      break;
  }
  return json({ ok: true });
}
