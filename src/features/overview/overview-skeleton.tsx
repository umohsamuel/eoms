import { Loading, Skeleton } from "@/components/ui/skeleton";

export function OverviewSkeleton() {
  return (
    <Loading label="Loading overview…" className="space-y-4 sm:space-y-5">
      <div className="space-y-3 pt-4 pb-6">
        <Skeleton className="h-[clamp(2rem,4.2vw,4rem)] w-[min(100%,38rem)]" />
        <Skeleton index={1} className="h-[clamp(2rem,4.2vw,4rem)] w-[min(86%,30rem)]" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} index={index} className="stat-card rounded-panel" />
        ))}
      </div>
      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[7fr_5fr]">
        {[0, 1].map((index) => (
          <div key={index} className="panel p-6 sm:p-7">
            <Skeleton index={index} className="h-5 w-56 max-w-full" />
            <Skeleton index={index} className="mt-3 h-4 w-40" />
            <Skeleton index={index + 1} className="mt-8 h-56" />
          </div>
        ))}
      </div>
    </Loading>
  );
}
