import type { NextRequest } from "next/server";
import { json, requireSession, simulateLatency } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import type { ApiData } from "@/types/api";
import type { Provider } from "@/types/providers";

export async function GET(request: NextRequest) {
  const { denied } = requireSession(request);
  if (denied) return denied;
  await simulateLatency();
  return json<ApiData<Provider[]> & { meta: { serverTime: string } }>({
    data: getRuntime().store.listProviders(),
    meta: { serverTime: new Date().toISOString() },
  });
}
