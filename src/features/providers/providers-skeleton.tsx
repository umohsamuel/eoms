import { Loading, Skeleton } from "@/components/ui/skeleton";

export function ProvidersSkeleton() {
  return (
    <>
      <div className="loading">
        <div className="display pt-2 pb-6 text-page">
          <Skeleton className="h-[1lh] w-[4.5em] max-w-full" />
        </div>
      </div>
      <RosterSkeleton />
    </>
  );
}

export function RosterSkeleton() {
  return (
    <Loading label="Loading providers…" className="panel p-1 sm:p-3">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="roster-row">
          <div className="roster-name space-y-2">
            <Skeleton index={index} className="h-8 w-64 max-w-full" />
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
