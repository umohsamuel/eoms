import { Loading, Skeleton } from "@/components/ui/feedback";

/** Shown while the page itself is on its way. */
export function ProvidersSkeleton() {
  return (
    <>
      <div className="loading [--skeleton-surface:var(--ground)]">
        <Skeleton className="mt-4 mb-10 h-[clamp(2.25rem,5.4vw,5rem)] w-[min(80%,26rem)]" />
      </div>
      <RosterSkeleton />
    </>
  );
}

export function RosterSkeleton() {
  return (
    <Loading label="Loading providers…" className="[--skeleton-surface:var(--ground)]">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="roster-row">
          <div className="roster-name space-y-2.5">
            <Skeleton index={index} className="h-10 w-64 max-w-full sm:h-12" />
            <Skeleton index={index} className="h-4 w-20" />
          </div>
          <Skeleton index={index} className="h-4 w-24" />
          <Skeleton index={index} className="h-4 w-36" />
          <Skeleton index={index} className="h-4 w-28 sm:ml-auto" />
        </div>
      ))}
    </Loading>
  );
}
