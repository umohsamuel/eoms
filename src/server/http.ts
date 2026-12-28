import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { ApiErrorBody, Role } from "@/lib/contracts";
import { getRuntime } from "./runtime";
import { SESSION_COOKIE, type Session } from "./sessions";

const NO_STORE = { "Cache-Control": "no-store" };

export function json<T>(body: T, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export function apiError(
  status: number,
  code: string,
  message: string,
  extra: Omit<ApiErrorBody["error"], "code" | "message"> = {},
): NextResponse {
  return json<ApiErrorBody>({ error: { code, message, ...extra } }, status);
}

type Guard = { session: Session; denied?: never } | { session?: never; denied: NextResponse };

/** Resolves the caller's session, or the 401/403 response to return instead. */
export function requireSession(request: NextRequest, role?: Role): Guard {
  const lookup = getRuntime().sessions.find(request.cookies.get(SESSION_COOKIE)?.value);
  if (lookup.state === "expired") {
    return { denied: apiError(401, "session_expired", "Your session has expired. Sign in again.") };
  }
  if (lookup.state === "missing") {
    return { denied: apiError(401, "unauthenticated", "Sign in to continue.") };
  }
  if (role && lookup.session.user.role !== role) {
    return {
      denied: apiError(403, "forbidden", "Only an Operations Admin can perform this action."),
    };
  }
  return { session: lookup.session };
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

/** Makes loading and in-progress states visible locally. Set API_LATENCY_MS=0 to disable. */
export async function simulateLatency(factor = 1): Promise<void> {
  const base = Number(process.env.API_LATENCY_MS ?? 250);
  if (base > 0) await new Promise((resolve) => setTimeout(resolve, base * factor));
}
