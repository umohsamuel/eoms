import type { NextRequest } from "next/server";
import { requestListQuerySchema } from "@/schemas/request-list-query";
import { apiError, json, requireSession, simulateLatency } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import type { Page } from "@/types/api";
import type { ServiceRequest } from "@/types/requests";

export async function GET(request: NextRequest) {
  const { denied } = requireSession(request);
  if (denied) return denied;

  const query = requestListQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) {
    const fields = [...new Set(query.error.issues.map((issue) => issue.path.join(".")))];
    return apiError(400, "invalid_query", `Invalid query parameters: ${fields.join(", ")}.`);
  }

  await simulateLatency();
  return json<Page<ServiceRequest>>(getRuntime().store.queryRequests(query.data));
}
