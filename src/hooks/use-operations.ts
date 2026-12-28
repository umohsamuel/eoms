"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLedger } from "@/components/realtime-provider";
import { api, ApiError } from "@/lib/api-client";
import type { MeResponse, RequestListQuery, User } from "@/lib/contracts";
import { queryKeys } from "@/lib/query-keys";
import { refreshBoard, refreshRequestCollections } from "@/lib/realtime/apply-event";

/** The server renders the first value; later checks notice an expired session. */
export function useCurrentUser(initialUser?: User) {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: ({ signal }) => api.me(signal),
    initialData: initialUser && ({ user: initialUser, expiresAt: "" } satisfies MeResponse),
    staleTime: 60_000,
    refetchInterval: 60_000,
    select: (response) => response.user,
  });
}

export function useRequestList(query: RequestListQuery) {
  const ledger = useLedger();
  return useQuery({
    queryKey: queryKeys.requestList(query),
    queryFn: async ({ signal }) => {
      const response = await api.listRequests(query, signal);
      return { ...response, data: response.data.map((request) => ledger.reconcile(request)) };
    },
    placeholderData: keepPreviousData,
  });
}

export function useRequestSummary() {
  return useQuery({
    queryKey: queryKeys.requestSummary,
    queryFn: async ({ signal }) => api.requestSummary(signal),
    select: (response) => response.data,
  });
}

/** Every request, without its route. Live events keep it current between refetches. */
export function useBoard() {
  const ledger = useLedger();
  return useQuery({
    queryKey: queryKeys.requestBoard,
    queryFn: async ({ signal }) => {
      const response = await api.requestBoard(signal);
      return { data: response.data.map((item) => ledger.reconcile(item)) };
    },
    select: (response) => response.data,
  });
}

/** Pass null while there is no request to show. */
export function useRequestDetail(id: string | null) {
  const ledger = useLedger();
  return useQuery({
    queryKey: queryKeys.requestDetail(id ?? ""),
    enabled: id !== null,
    queryFn: async ({ signal }) => {
      if (id === null) throw new Error("No request to load");
      const response = await api.getRequest(id, signal);
      return { data: ledger.reconcile(response.data) };
    },
    select: (response) => response.data,
  });
}

export function useProviders() {
  const ledger = useLedger();
  return useQuery({
    queryKey: queryKeys.providers,
    queryFn: async ({ signal }) => {
      const response = await api.listProviders(signal);
      return { ...response, data: response.data.map((provider) => ledger.reconcile(provider)) };
    },
    select: (response) => response.data,
  });
}

export function useCancelRequest(id: string) {
  const queryClient = useQueryClient();
  const ledger = useLedger();
  return useMutation({
    mutationFn: () => api.cancelRequest(id),
    onSuccess: (response) => {
      queryClient.setQueryData(queryKeys.requestDetail(id), {
        data: ledger.reconcile(response.data),
      });
      refreshRequestCollections(queryClient);
      refreshBoard(queryClient);
    },
    onError: (error) => {
      // 404 and 409 mean this screen is out of date; show what the server has now.
      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.requests });
      }
    },
  });
}
