import "server-only";
import { NextResponse } from "next/server";
import type { $ZodError } from "zod/v4/core";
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

export function invalidQuery(error: $ZodError): NextResponse {
  const fields = [...new Set(error.issues.map((issue) => issue.path.join(".")))];
  return apiError(400, "invalid_query", `Invalid query parameters: ${fields.join(", ")}.`);
}
