import type { NextRequest } from "next/server";
import { apiError, json, requireSession, simulateLatency } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import type { ApiData } from "@/types/api";
import type { ServiceRequest } from "@/types/requests";

export async function GET(request: NextRequest, context: RouteContext<"/api/requests/[id]">) {
  const { denied } = requireSession(request);
  if (denied) return denied;

  const { id } = await context.params;
  await simulateLatency();
  const found = getRuntime().store.getRequest(id);
  if (!found) return apiError(404, "not_found", `Request ${id} does not exist.`);
  return json<ApiData<ServiceRequest>>({ data: found });
}
