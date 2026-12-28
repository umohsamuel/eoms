import { Loading, Skeleton } from "@/components/ui/feedback";

/** Shown while the page itself is on its way. */
export function LiveSkeleton() {
  return (
    <div className="loading live-layout">
      <div className="live-map board overflow-hidden [--skeleton-surface:var(--board)]">
        <Skeleton className="size-full rounded-none [--pitch:0.5625rem]" />
      </div>
      <div className="live-list panel">
        <ProviderRowsSkeleton />
      </div>
    </div>
  );
}

export function ProviderRowsSkeleton() {
  return (
    <Loading label="Loading providers…" className="p-2.5">
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="flex h-20 gap-3.5 px-3 pt-3">
          <Skeleton index={index} className="size-8 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton index={index} className="h-4 w-32" />
            <Skeleton index={index} className="h-3 w-40" />
          </div>
        </div>
      ))}
    </Loading>
  );
}
