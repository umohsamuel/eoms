"use client";

import { useQuery } from "@tanstack/react-query";
import { useLedger } from "@/components/realtime-provider";
import { QUERY_KEYS } from "@/constants/query-keys";
import { providersService } from "@/services/providers-service";

export function useProviders() {
  const ledger = useLedger();
  return useQuery({
    queryKey: QUERY_KEYS.providers,
    queryFn: async ({ signal }) => ledger.reconcileAll(await providersService.list(signal)),
  });
}
