import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/constants/session";
import { rejectCrossOrigin } from "@/server/route";
import { getRuntime } from "@/server/runtime";

export async function POST(request: NextRequest) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) return crossOrigin;

  getRuntime().sessions.destroy(request.cookies.get(SESSION_COOKIE)?.value);
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
