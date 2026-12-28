import { isAxiosError, isCancel } from "axios";
import type { ApiErrorBody } from "@/types/api";

export class ApiError extends Error {
  constructor(
    /** HTTP status, or 0 when no answer arrived. */
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Turns whatever axios throws into an ApiError with a message that can be shown to people. */
export function toApiError(cause: unknown): unknown {
  if (isCancel(cause) || !isAxiosError<ApiErrorBody>(cause)) return cause;
  if (!cause.response) {
    return new ApiError(0, "network_error", "Could not reach the server. Check your connection.");
  }
  const { status, data } = cause.response;
  return new ApiError(
    status,
    data?.error?.code ?? "unexpected_error",
    data?.error?.message ?? "The server could not complete this request.",
  );
}
