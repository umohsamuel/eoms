import type { NextRequest } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE } from "@/constants/session";
import { env } from "@/server/env";
import { apiError, json } from "@/server/http";
import { rejectCrossOrigin, simulateLatency } from "@/server/route";
import { getRuntime } from "@/server/runtime";
import { toSessionInfo } from "@/server/sessions";
import { verifyCredentials } from "@/server/users";
import type { SessionInfo } from "@/types/auth";

const credentialsSchema = z.object({
  email: z.string().min(1).max(200),
  password: z.string().min(1).max(200),
});

export async function POST(request: NextRequest) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) return crossOrigin;

  if (env.sessionSecretMissing) {
    console.error("Set SESSION_SECRET to at least 32 random characters, then deploy again.");
    return apiError(500, "not_configured", "Sign-in is not set up: SESSION_SECRET is missing.");
  }

  const body = credentialsSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return apiError(400, "invalid_body", "Enter your email and password.");

  await simulateLatency();
  const user = verifyCredentials(body.data.email, body.data.password);
  if (!user) return apiError(401, "invalid_credentials", "Email or password is incorrect.");

  const { sessions } = getRuntime();
  // A new ID on every sign-in prevents session fixation.
  sessions.end(request.cookies.get(SESSION_COOKIE)?.value);
  const { token, session } = sessions.create(user);

  const response = json<SessionInfo>(toSessionInfo(session));
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure:
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https",
    // No Max-Age: the server decides when the session ends and can report it as expired.
  });
  return response;
}
