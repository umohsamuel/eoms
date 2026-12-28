import type { NextRequest } from "next/server";
import { json, requireSession } from "@/server/http";
import type { SessionInfo } from "@/types/auth";

export async function GET(request: NextRequest) {
  const { session, denied } = requireSession(request);
  if (denied) return denied;
  return json<SessionInfo>({
    user: session.user,
    expiresAt: new Date(session.expiresAt).toISOString(),
  });
}
