import type { QueryClient } from "@tanstack/react-query";
import type { LiveEvent, ProviderEvent, RequestEvent } from "@/schemas/live-event";
import type { ApiData, Page } from "@/types/api";
import type { Provider } from "@/types/providers";
import type { BoardItem, ServiceRequest } from "@/types/requests";
import { queryKeys } from "../query-keys";

export function applyEventToCache(queryClient: QueryClient, event: LiveEvent): void {
  if (event.type === "provider.updated") applyProviderEvent(queryClient, event);
  else applyRequestEvent(queryClient, event);
}

function applyProviderEvent(queryClient: QueryClient, event: ProviderEvent): void {
  queryClient.setQueryData<ApiData<Provider[]>>(queryKeys.providers, (current) =>
    current && { ...current, data: current.data.map((provider) => merge(provider, event)) },
  );
}

function applyRequestEvent(queryClient: QueryClient, event: RequestEvent): void {
  queryClient.setQueryData<ApiData<ServiceRequest>>(queryKeys.requestDetail(event.entityId), (current) =>
    current && { data: merge(current.data, event) },
  );
  queryClient.setQueryData<ApiData<BoardItem[]>>(queryKeys.requestBoard, (current) =>
    current && { data: current.data.map((item) => merge(item, event)) },
  );
  queryClient.setQueriesData<Page<ServiceRequest>>({ queryKey: queryKeys.requestLists }, (current) =>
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
  void queryClient.invalidateQueries({ queryKey: queryKeys.requestLists });
  void queryClient.invalidateQueries({ queryKey: queryKeys.requestSummary });
}

export function refreshBoard(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.requestBoard });
}

export async function resynchronise(queryClient: QueryClient): Promise<void> {
  const refetch = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.requests }),
      queryClient.invalidateQueries({ queryKey: queryKeys.providers }),
    ]);
  const firstFetches = queryClient.isFetching({
    predicate: ({ state }) => state.data === undefined,
  });
  await refetch();
  // A first fetch that is under way is not restarted, so that something shows soon. Its answer
  // can be older than the stream, though, and then nothing would report what happened in between.
  if (firstFetches > 0) await refetch();
}
