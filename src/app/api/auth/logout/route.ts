import { NextResponse, type NextRequest } from "next/server";
import { rejectCrossOrigin } from "@/server/http";
import { getRuntime } from "@/server/runtime";
import { SESSION_COOKIE } from "@/server/sessions";

/** Safe to repeat: signing out without a session is still a success. */
export async function POST(request: NextRequest) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) return crossOrigin;

  getRuntime().sessions.destroy(request.cookies.get(SESSION_COOKIE)?.value);
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
