import type { NextRequest } from "next/server";
import {
  apiError,
  json,
  rejectCrossOrigin,
  requireSession,
  simulateLatency,
} from "@/server/http";
import { getRuntime } from "@/server/runtime";
import type { ApiData } from "@/types/api";
import type { ServiceRequest } from "@/types/requests";

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/requests/[id]/cancel">,
) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) return crossOrigin;
  const { denied } = requireSession(request, "admin");
  if (denied) return denied;

  const { id } = await context.params;
  await simulateLatency(2);

  const result = getRuntime().store.cancelRequest(id);
  switch (result.outcome) {
    case "not_found":
      return apiError(404, "not_found", `Request ${id} does not exist.`);
    case "conflict":
      return apiError(
        409,
        "not_pending",
        `Request ${id} is already ${result.request.status}, so it can no longer be cancelled.`,
        { currentStatus: result.request.status },
      );
    case "cancelled":
      return json<ApiData<ServiceRequest>>({ data: result.request });
  }
}
