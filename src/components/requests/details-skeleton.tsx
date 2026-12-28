"use client";

import { useParams } from "next/navigation";
import { DotText } from "@/components/dots/dot-text";
import { Loading, Skeleton } from "@/components/ui/feedback";
import { StatusHero } from "./status-hero";

/** Shown while the page itself is on its way. The ID's cells are laid out but still unlit. */
export function DetailsSkeleton() {
  const { id } = useParams<{ id?: string }>();
  return (
    <div className="space-y-4 pt-1 sm:space-y-5">
      <StatusHero>
        <div className="h-11" />
        <div className="mt-6 aspect-[45/7] w-full max-w-[46rem]">
          {id && <DotText text={decodeURIComponent(id)} lit={false} className="w-full" />}
        </div>
        <SituationSkeleton />
      </StatusHero>
      <FactsSkeleton />
    </div>
  );
}

export function SituationSkeleton() {
  return (
    <Loading label="Loading request…" className="mt-7 space-y-3 [--skeleton-surface:var(--board)]">
      <Skeleton className="h-6 w-28" />
      <Skeleton index={1} className="h-8 w-[min(100%,30rem)]" />
    </Loading>
  );
}

export function FactsSkeleton() {
  return (
    <div className="loading grid gap-4 sm:gap-5 lg:grid-cols-[7fr_5fr]">
      <div className="board h-[30rem] overflow-hidden rounded-panel [--skeleton-surface:var(--board)] lg:h-[34rem]">
        <Skeleton className="size-full rounded-none [--pitch:0.5625rem]" />
      </div>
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
