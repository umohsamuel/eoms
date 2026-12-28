import { Loading, Skeleton } from "@/components/ui/skeleton";

export function OverviewSkeleton() {
  return (
    <Loading label="Loading overview…" className="space-y-gutter">
      <div className="space-y-3 pt-4 pb-6">
        <Skeleton className="h-[clamp(2rem,4.2vw,4rem)] w-[min(100%,38rem)]" />
        <Skeleton index={1} className="h-[clamp(2rem,4.2vw,4rem)] w-[min(86%,30rem)]" />
      </div>
      <div className="grid grid-cols-2 gap-gutter lg:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} index={index} className="stat-card rounded-panel" />
        ))}
      </div>
      <div className="grid gap-gutter xl:grid-cols-2">
        {[0, 1].map((index) => (
          <div key={index} className="panel p-inset">
            <Skeleton index={index} className="h-5 w-56 max-w-full" />
            <Skeleton index={index} className="mt-3 h-4 w-40" />
            <Skeleton index={index + 1} className="mt-8 h-56" />
          </div>
        ))}
      </div>
    </Loading>
  );
}
