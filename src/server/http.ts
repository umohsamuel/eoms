import "server-only";
import { NextResponse } from "next/server";
import type { ApiErrorBody } from "@/types/api";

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
