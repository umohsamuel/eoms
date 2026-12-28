import type { Coordinates } from "@/types/geo";
import type { RequestListQuery } from "@/types/requests";

export const QUERY_KEYS = {
  me: ["me"],
  providers: ["providers"],
  directions: (way?: { from: Coordinates; to: Coordinates }) =>
    ["directions", way?.from.lat, way?.from.lng, way?.to.lat, way?.to.lng] as const,
  requests: ["requests"],
  requestLists: ["requests", "list"],
  requestList: (query: RequestListQuery) => ["requests", "list", query] as const,
  requestSummary: ["requests", "summary"],
  requestBoard: ["requests", "board"],
  requestDetail: (id: string) => ["requests", "detail", id] as const,
} as const;
