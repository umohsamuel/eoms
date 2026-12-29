import type { Coordinates } from "@/types/geo";
import type { RequestListQuery } from "@/types/requests";

const REQUESTS = "/api/requests";
const request = (id: string) => `${REQUESTS}/${encodeURIComponent(id)}`;
const params = (values: Partial<RequestListQuery>) =>
  new URLSearchParams(Object.entries(values).map(([key, value]) => [key, String(value)]));
const point = ({ lat, lng }: Coordinates) => `${lat},${lng}`;

/** Every endpoint. The server preloads some of these, so both sides must build the same URL. */
export const API_ROUTES = {
  login: "/api/auth/login",
  logout: "/api/auth/logout",
  me: "/api/auth/me",
  events: "/api/events",
  providers: "/api/providers",
  directions: (from: Coordinates, to: Coordinates) =>
    `/api/directions?from=${point(from)}&to=${point(to)}`,
  requestSummary: `${REQUESTS}/summary`,
  requestBoard: `${REQUESTS}/board`,
  requestList: (query: RequestListQuery) => `${REQUESTS}?${params(query)}`,
  requestExport: ({ search, status, sort, order }: RequestListQuery) =>
    `${REQUESTS}/export?${params({ search, status, sort, order })}`,
  request,
  cancelRequest: (id: string) => `${request(id)}/cancel`,
} as const;
