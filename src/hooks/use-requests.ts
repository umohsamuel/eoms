"use client";

import {
  keepPreviousData,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useLedger } from "@/components/realtime-provider";
import { QUERY_KEYS } from "@/constants/query-keys";
import { refreshBoard, refreshRequestCollections } from "@/lib/realtime/apply-event";
import { ApiError } from "@/services/api-error";
import { requestsService } from "@/services/requests-service";
import type { RequestListQuery } from "@/types/requests";

export function useRequestList(query: RequestListQuery) {
  const ledger = useLedger();
  return useQuery({
    queryKey: QUERY_KEYS.requestList(query),
    queryFn: async ({ signal }) => {
      const page = await requestsService.list(query, signal);
      return { ...page, data: ledger.reconcileAll(page.data) };
    },
    placeholderData: keepPreviousData,
  });
}

export function useRequestSummary() {
  return useQuery({
    queryKey: QUERY_KEYS.requestSummary,
    queryFn: ({ signal }) => requestsService.summary(signal),
  });
}

/** Every request in brief, for the charts and the search. */
export function useBoard() {
  const ledger = useLedger();
  return useQuery({
    queryKey: QUERY_KEYS.requestBoard,
    queryFn: async ({ signal }) => ledger.reconcileAll(await requestsService.board(signal)),
  });
}

export function useRequestDetail(id: string | null) {
  const ledger = useLedger();
  return useQuery({
    queryKey: QUERY_KEYS.requestDetail(id ?? ""),
    queryFn:
      id === null
        ? skipToken
        : async ({ signal }) => ledger.reconcile(await requestsService.get(id, signal)),
  });
}

export function useCancelRequest(id: string) {
  const queryClient = useQueryClient();
  const ledger = useLedger();
  return useMutation({
    mutationFn: () => requestsService.cancel(id),
    onSuccess: (request) => {
      queryClient.setQueryData(QUERY_KEYS.requestDetail(id), ledger.reconcile(request));
      refreshRequestCollections(queryClient);
      refreshBoard(queryClient);
    },
    onError: (error) => {
      // 404 and 409 mean this screen is out of date; show what the server has now.
      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.requests });
      }
    },
  });
}
