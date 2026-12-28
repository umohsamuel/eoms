import { apiError, json } from "@/server/http";
import { withSession } from "@/server/route";
import { getRuntime } from "@/server/runtime";
import type { ApiData } from "@/types/api";
import type { ServiceRequest } from "@/types/requests";

export const POST = withSession<{ id: string }>(
  ({ params: { id }, session }) => {
    const result = getRuntime().store.cancelRequest(id, session.user.name);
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
  },
  { role: "admin", latency: 2 },
);
