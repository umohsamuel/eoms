import { apiError, json } from "@/server/http";
import { withSession } from "@/server/route";
import { getRuntime } from "@/server/runtime";
import type { ApiData } from "@/types/api";
import type { ServiceRequest } from "@/types/requests";

export const GET = withSession<{ id: string }>(({ params: { id } }) => {
  const found = getRuntime().store.getRequest(id);
  if (!found) return apiError(404, "not_found", `Request ${id} does not exist.`);
  return json<ApiData<ServiceRequest>>({ data: found });
});
