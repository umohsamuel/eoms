import { Loading, Skeleton } from "@/components/ui/feedback";

export function OverviewSkeleton() {
  return (
    <Loading label="Loading overview…" className="space-y-4 sm:space-y-5">
      <div className="space-y-3 pt-4 pb-6 [--skeleton-surface:var(--ground)]">
        <Skeleton className="h-[clamp(2rem,4.2vw,4rem)] w-[min(100%,38rem)]" />
        <Skeleton index={1} className="h-[clamp(2rem,4.2vw,4rem)] w-[min(86%,30rem)]" />
      </div>
      <div className="board rounded-panel p-5 [--skeleton-surface:var(--board)] sm:p-7">
        <Skeleton className="h-11 w-64 rounded-full" />
        <div className="mt-5 grid h-[6.75rem] grid-cols-4 items-start gap-6">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} index={index} className="h-16 w-4/5 max-w-32 [--pitch:0.625rem]" />
          ))}
        </div>
        <Skeleton className="mt-3 h-44 rounded-none [--pitch:2rem] sm:h-52" />
        <Skeleton index={2} className="mt-20 h-32 rounded-none sm:h-36" />
      </div>
      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[5fr_7fr]">
        <Skeleton className="h-[26rem] rounded-panel bg-panel [--pitch:0.75rem]" />
        <Skeleton index={2} className="h-[26rem] rounded-panel bg-panel [--pitch:0.75rem]" />
      </div>
    </Loading>
  );
}
