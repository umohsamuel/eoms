import type { RequestListQuery } from "@/types/requests";

const REQUESTS = "/api/requests";
const request = (id: string) => `${REQUESTS}/${encodeURIComponent(id)}`;

/** Every endpoint. The server preloads some of these, so both sides must build the same URL. */
export const API_ROUTES = {
  login: "/api/auth/login",
  logout: "/api/auth/logout",
  me: "/api/auth/me",
  events: "/api/events",
  providers: "/api/providers",
  requestSummary: `${REQUESTS}/summary`,
  requestBoard: `${REQUESTS}/board`,
  requestList: (query: RequestListQuery) =>
    `${REQUESTS}?${new URLSearchParams(
      Object.entries(query).map(([key, value]) => [key, String(value)]),
    )}`,
  request,
  cancelRequest: (id: string) => `${request(id)}/cancel`,
} as const;
