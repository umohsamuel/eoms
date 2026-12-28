"use client";

import { useMemo } from "react";
import { ErrorState } from "@/components/ui/feedback";
import { useBoard } from "@/hooks/use-operations";
import { toLife } from "@/lib/insights";
import { AcceptTimes } from "./accept-times";
import { ActivityFeed } from "./activity-feed";
import { Board } from "./board";
import { CrewPanel } from "./crew-panel";
import { Headline } from "./headline";
import { OverviewSkeleton } from "./overview-skeleton";
import { WaitingList } from "./waiting-list";

export function Overview() {
  const { data, error, isFetching, refetch } = useBoard();
  const lives = useMemo(() => data?.map(toLife), [data]);

  if (!lives) {
    if (!error) return <OverviewSkeleton />;
    return (
      <>
        <h1 className="display mb-8 text-5xl">Overview</h1>
        <ErrorState
          title="Requests did not load"
          message={error.message}
          onRetry={() => refetch()}
          retrying={isFetching}
        />
      </>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="pt-2 pb-4 sm:pt-4 sm:pb-6">
        <Headline lives={lives} />
      </div>
      {error && (
        <ErrorState
          title="The overview could not be refreshed"
          message={`${error.message} You are seeing the last version that loaded.`}
          onRetry={() => refetch()}
          retrying={isFetching}
        />
      )}
      <Board lives={lives} />
      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[5fr_7fr]">
        <WaitingList lives={lives} />
        <CrewPanel />
      </div>
      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[7fr_5fr]">
        <AcceptTimes lives={lives} />
        <ActivityFeed lives={lives} />
      </div>
    </div>
  );
}
