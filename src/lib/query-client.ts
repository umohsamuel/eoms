import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { SECOND } from "@/constants/time";
import { ApiError } from "@/services/api-error";

const MAX_RETRIES = 2;

function isRetryable(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 0 || error.status >= 500);
}

/** Every 401, from any query or mutation, ends the session in one place. */
export function createQueryClient(onUnauthorized: () => void): QueryClient {
  const onError = (error: Error) => {
    if (error instanceof ApiError && error.status === 401) onUnauthorized();
  };
  return new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 10 * SECOND,
        retry: (failures, error) => isRetryable(error) && failures < MAX_RETRIES,
        retryDelay: (attempt) => Math.min(SECOND / 2 * 2 ** attempt, 4 * SECOND),
      },
      // Never repeat a write automatically; the person decides whether to try again.
      mutations: { retry: false },
    },
  });
}
