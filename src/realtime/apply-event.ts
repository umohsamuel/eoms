import type { QueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/query-keys";
import type { LiveEvent, ProviderEvent, RequestEvent } from "@/schemas/live-event";
import type { Page } from "@/types/api";
import type { Provider } from "@/types/providers";
import type { BoardItem, ServiceRequest } from "@/types/requests";

export function applyEventToCache(queryClient: QueryClient, event: LiveEvent): void {
  if (event.type === "provider.updated") applyProviderEvent(queryClient, event);
  else applyRequestEvent(queryClient, event);
}

function applyProviderEvent(queryClient: QueryClient, event: ProviderEvent): void {
  queryClient.setQueryData<Provider[]>(QUERY_KEYS.providers, (current) =>
    current?.map((provider) => merge(provider, event)),
  );
}

function applyRequestEvent(queryClient: QueryClient, event: RequestEvent): void {
  const { requestDetail, requestBoard, requestLists } = QUERY_KEYS;
  queryClient.setQueryData<ServiceRequest>(requestDetail(event.entityId), (current) =>
    current && merge(current, event),
  );
  queryClient.setQueryData<BoardItem[]>(requestBoard, (current) =>
    current?.map((item) => merge(item, event)),
  );
  queryClient.setQueriesData<Page<ServiceRequest>>({ queryKey: requestLists }, (current) =>
    current && { ...current, data: current.data.map((request) => merge(request, event)) },
  );
}

function merge<T extends { id: string; version: number }>(entity: T, event: LiveEvent): T {
  if (entity.id !== event.entityId || entity.version >= event.sequence) return entity;
  return { ...entity, ...event.changes, version: event.sequence };
}

/**
 * Which rows belong on a page, their order, and the totals can only be worked
 * out by the API, so those are refetched after a status change.
 */
export function refreshRequestCollections(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.requestLists });
  void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.requestSummary });
}

export function refreshBoard(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.requestBoard });
}

export async function resynchronise(queryClient: QueryClient): Promise<void> {
  const refetch = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.requests }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.providers }),
    ]);
  const firstFetches = queryClient.isFetching({
    predicate: ({ state }) => state.data === undefined,
  });
  await refetch();
  // A first fetch that is under way is not restarted, so that something shows soon. Its answer
  // can be older than the stream, though, and then nothing would report what happened in between.
  if (firstFetches > 0) await refetch();
}
