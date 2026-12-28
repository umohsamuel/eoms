"use client";

import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/query-keys";
import { useLedger } from "@/realtime/use-connection";
import { providersService } from "@/services/providers-service";

export function useProviders() {
  const ledger = useLedger();
  return useQuery({
    queryKey: QUERY_KEYS.providers,
    queryFn: async ({ signal }) => ledger.reconcileAll(await providersService.list(signal)),
  });
}

/** Whoever is on a request right now. */
export function useCourierOf(requestId: string) {
  const { data: providers } = useProviders();
  return providers?.find(({ activeRequestId }) => activeRequestId === requestId);
}
