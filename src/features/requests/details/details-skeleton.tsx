"use client";

import { useParams } from "next/navigation";
import { Loading, Skeleton } from "@/components/ui/skeleton";
import { RequestTitle, StatusHero } from "./status-hero";

export function DetailsSkeleton() {
  const { id } = useParams<{ id?: string }>();
  return (
    <div className="space-y-4 pt-1 sm:space-y-5">
      <StatusHero>
        <div className="h-11" />
        {id && <RequestTitle>{decodeURIComponent(id)}</RequestTitle>}
        <SituationSkeleton />
      </StatusHero>
      <FactsSkeleton />
    </div>
  );
}

export function SituationSkeleton() {
  return (
    <Loading label="Loading request…" className="mt-7 space-y-3">
      <Skeleton className="h-6 w-28" />
      <Skeleton index={1} className="h-8 w-[min(100%,30rem)]" />
    </Loading>
  );
}

export function FactsSkeleton() {
  return (
    <div className="loading grid gap-4 sm:gap-5 lg:grid-cols-[7fr_5fr]">
      <div className="street-map h-[30rem] rounded-panel lg:h-[34rem]" />
      <div className="panel space-y-8 p-6 sm:p-7">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="flex gap-4">
            <Skeleton index={index} className="size-5 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton index={index} className="h-4 w-40" />
              <Skeleton index={index} className="h-4 w-56 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
