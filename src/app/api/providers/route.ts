import type { NextRequest } from "next/server";
import type { ProvidersResponse } from "@/lib/contracts";
import { json, requireSession, simulateLatency } from "@/server/http";
import { getRuntime } from "@/server/runtime";

export async function GET(request: NextRequest) {
  const { denied } = requireSession(request);
  if (denied) return denied;
  await simulateLatency();
  return json<ProvidersResponse>({
    data: getRuntime().store.listProviders(),
    meta: { serverTime: new Date().toISOString() },
  });
}
