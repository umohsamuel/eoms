import type { NextRequest } from "next/server";
import { json, requireSession, simulateLatency } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import type { ApiData } from "@/types/api";
import type { RequestSummary } from "@/types/requests";

export async function GET(request: NextRequest) {
  const { denied } = requireSession(request);
  if (denied) return denied;
  await simulateLatency();
  return json<ApiData<RequestSummary>>({ data: getRuntime().store.summary() });
}
