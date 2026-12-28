import type { NextRequest } from "next/server";
import type { RequestSummaryResponse } from "@/lib/contracts";
import { json, requireSession, simulateLatency } from "@/server/http";
import { getRuntime } from "@/server/runtime";

export async function GET(request: NextRequest) {
  const { denied } = requireSession(request);
  if (denied) return denied;
  await simulateLatency();
  return json<RequestSummaryResponse>({ data: getRuntime().store.summary() });
}
