"use client";

import { useMemo } from "react";
import { QueryError } from "@/components/ui/error-state";
import { PageHeading } from "@/components/ui/page-heading";
import { useBoard } from "@/hooks/use-requests";
import { toLife } from "@/lib/insights";
import { AcceptTimes } from "./accept-times";
import { ActivityFeed } from "./activity-feed";
import { Board } from "./board";
import { CrewPanel } from "./crew-panel";
import { Headline } from "./headline";
import { OverviewSkeleton } from "./overview-skeleton";
import { WaitingList } from "./waiting-list";

export function Overview() {
  const query = useBoard();
  const { data, error } = query;
  const lives = useMemo(() => data?.map(toLife), [data]);

  if (!lives) {
    if (!error) return <OverviewSkeleton />;
    return (
      <>
        <PageHeading>Overview</PageHeading>
        <QueryError query={query} subject="Requests" />
      </>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="pt-2 pb-4 sm:pt-4 sm:pb-6">
        <Headline lives={lives} />
      </div>
      <QueryError query={query} subject="The overview" />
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
