import type { ApiData, ApiErrorBody, Page } from "@/types/api";
import type { SessionInfo } from "@/types/auth";
import type { Provider } from "@/types/providers";
import type { BoardItem, RequestListQuery, RequestSummary, ServiceRequest } from "@/types/requests";

export class ApiError extends Error {
  constructor(
    /** HTTP status, or 0 when no response arrived. */
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, { credentials: "same-origin", ...init });
  } catch (cause) {
    if (init?.signal?.aborted) throw cause;
    throw new ApiError(0, "network_error", "Could not reach the server. Check your connection.");
  }
  if (response.status === 204) return undefined as T;

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (body as ApiErrorBody | null)?.error;
    throw new ApiError(
      response.status,
      error?.code ?? "unexpected_error",
      error?.message ?? "The server could not complete this request.",
    );
  }
  return body as T;
}

export const apiPaths = {
  requests: (query: RequestListQuery) =>
    `/api/requests?${new URLSearchParams(
      Object.entries(query).map(([key, value]) => [key, String(value)]),
    )}`,
  request: (id: string) => `/api/requests/${encodeURIComponent(id)}`,
  summary: "/api/requests/summary",
  board: "/api/requests/board",
  providers: "/api/providers",
};

const post = (body?: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const api = {
  login: (email: string, password: string) =>
    request<SessionInfo>("/api/auth/login", post({ email, password })),
  logout: () => request<void>("/api/auth/logout", post()),
  me: (signal?: AbortSignal) => request<SessionInfo>("/api/auth/me", { signal }),
  listRequests: (query: RequestListQuery, signal?: AbortSignal) =>
    request<Page<ServiceRequest>>(apiPaths.requests(query), { signal }),
  requestSummary: (signal?: AbortSignal) =>
    request<ApiData<RequestSummary>>(apiPaths.summary, { signal }),
  requestBoard: (signal?: AbortSignal) => request<ApiData<BoardItem[]>>(apiPaths.board, { signal }),
  getRequest: (id: string, signal?: AbortSignal) =>
    request<ApiData<ServiceRequest>>(apiPaths.request(id), { signal }),
  cancelRequest: (id: string) => request<ApiData<ServiceRequest>>(`${apiPaths.request(id)}/cancel`, post()),
  listProviders: (signal?: AbortSignal) =>
    request<ApiData<Provider[]>>(apiPaths.providers, { signal }),
};
