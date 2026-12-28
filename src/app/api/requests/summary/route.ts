import { json } from "@/server/http";
import { withSession } from "@/server/route";
import { getRuntime } from "@/server/runtime";
import type { ApiData } from "@/types/api";
import type { RequestSummary } from "@/types/requests";

export const GET = withSession(() =>
  json<ApiData<RequestSummary>>({ data: getRuntime().store.summary() }),
);
