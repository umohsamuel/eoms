import { requestListQuerySchema } from "@/schemas/request-list-query";
import { apiError, json } from "@/server/http";
import { withSession } from "@/server/route";
import { getRuntime } from "@/server/runtime";
import type { Page } from "@/types/api";
import type { ServiceRequest } from "@/types/requests";

export const GET = withSession(({ request }) => {
  const query = requestListQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) {
    const fields = [...new Set(query.error.issues.map((issue) => issue.path.join(".")))];
    return apiError(400, "invalid_query", `Invalid query parameters: ${fields.join(", ")}.`);
  }
  return json<Page<ServiceRequest>>(getRuntime().store.queryRequests(query.data));
});
