"use client";

import { useMemo } from "react";
import { QueryError } from "@/components/ui/error-state";
import { PageHeading } from "@/components/ui/page-heading";
import { SECOND } from "@/constants/time";
import { useNow } from "@/hooks/use-now";
import { useBoard } from "@/hooks/use-requests";
import { lastChange, toLife } from "@/lib/request-life";
import { AcceptTimes } from "./accept-times";
import { ActivityFeed } from "./activity-feed";
import { CrewPanel } from "./crew-panel";
import { Headline } from "./headline";
import { OverviewSkeleton } from "./overview-skeleton";
import { RequestTrends } from "./request-trends";
import { WaitingList } from "./waiting-list";

export function Overview() {
  const query = useBoard();
  const { data, error } = query;
  const lives = useMemo(() => data?.map(toLife), [data]);
  const clock = useNow(5 * SECOND);
  // One moment for the whole page. The clock moves in steps, so an event can be ahead of it.
  const now = useMemo(() => Math.max(clock, lastChange(lives ?? [])), [clock, lives]);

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
        <Headline lives={lives} now={now} />
      </div>
      <QueryError query={query} subject="The overview" />
      <RequestTrends lives={lives} now={now} />
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <WaitingList lives={lives} now={now} />
        <CrewPanel />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <AcceptTimes lives={lives} />
        <ActivityFeed lives={lives} />
      </div>
    </div>
  );
}
