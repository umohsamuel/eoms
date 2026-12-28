import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import { ROLE_LABELS } from "@/constants/roles";
import { SESSION_COOKIE } from "@/constants/session";
import type { Role } from "@/types/auth";
import { env } from "./env";
import { apiError } from "./http";
import { getRuntime } from "./runtime";
import type { Session } from "./sessions";

type Call<Params> = { request: NextRequest; params: Params; session: Session };

type Options = {
  /** The only role that may call the route. */
  role?: Role;
  /** The share of the artificial delay that the route gets. */
  latency?: number;
};

/** Makes an API route for people who are signed in. Everyone else is refused before `handler` runs. */
export function withSession<Params = unknown>(
  handler: (call: Call<Params>) => Response | Promise<Response>,
  { role, latency = 1 }: Options = {},
) {
  return async (
    request: NextRequest,
    context?: { params: Promise<Params> },
  ): Promise<Response> => {
    const crossOrigin = request.method === "GET" ? null : rejectCrossOrigin(request);
    if (crossOrigin) return crossOrigin;

    const lookup = getRuntime().sessions.find(request.cookies.get(SESSION_COOKIE)?.value);
    if (lookup.state === "expired") {
      return apiError(401, "session_expired", "Your session has expired. Sign in again.");
    }
    if (lookup.state === "missing") {
      return apiError(401, "unauthenticated", "Sign in to continue.");
    }
    if (role && lookup.session.user.role !== role) {
      return apiError(403, "forbidden", `Only an ${ROLE_LABELS[role]} can perform this action.`);
    }

    await simulateLatency(latency);
    return handler({ request, session: lookup.session, params: (await context?.params) as Params });
  };
}

/**
 * CSRF defence for state-changing requests, on top of the SameSite cookie: a
 * browser always sends Origin on a cross-site POST, so a mismatch is rejected.
 */
export function rejectCrossOrigin(request: NextRequest): NextResponse | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const host = request.headers.get("host") ?? request.nextUrl.host;
  if (URL.canParse(origin) && new URL(origin).host === host) return null;
  return apiError(403, "cross_origin", "Cross-origin requests are not allowed.");
}

export async function simulateLatency(share = 1): Promise<void> {
  const delay = env.latencyMs * share;
  if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
}
