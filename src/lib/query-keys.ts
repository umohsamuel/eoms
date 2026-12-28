import type { RequestListQuery } from "@/types/requests";

export const queryKeys = {
  me: ["me"] as const,
  requests: ["requests"] as const,
  requestLists: ["requests", "list"] as const,
  requestList: (query: RequestListQuery) => ["requests", "list", query] as const,
  requestSummary: ["requests", "summary"] as const,
  requestBoard: ["requests", "board"] as const,
  requestDetail: (id: string) => ["requests", "detail", id] as const,
  providers: ["providers"] as const,
};
