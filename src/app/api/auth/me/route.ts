import type { NextRequest } from "next/server";
import type { MeResponse } from "@/lib/contracts";
import { json, requireSession } from "@/server/http";

export async function GET(request: NextRequest) {
  const { session, denied } = requireSession(request);
  if (denied) return denied;
  return json<MeResponse>({
    user: session.user,
    expiresAt: new Date(session.expiresAt).toISOString(),
  });
}
