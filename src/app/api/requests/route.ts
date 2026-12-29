import { requestListQuerySchema } from "@/schemas/request-list-query";
import { invalidQuery, json } from "@/server/http";
import { withSession } from "@/server/route";
import { getRuntime } from "@/server/runtime";
import type { Page } from "@/types/api";
import type { ServiceRequest } from "@/types/requests";

export const GET = withSession(({ request }) => {
  const query = requestListQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) return invalidQuery(query.error);
  return json<Page<ServiceRequest>>(getRuntime().store.queryRequests(query.data));
});
