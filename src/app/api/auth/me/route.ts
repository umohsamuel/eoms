import { json } from "@/server/http";
import { withSession } from "@/server/route";
import { toSessionInfo } from "@/server/sessions";
import type { SessionInfo } from "@/types/auth";

export const GET = withSession(({ session }) => json<SessionInfo>(toSessionInfo(session)), {
  latency: 0,
});
