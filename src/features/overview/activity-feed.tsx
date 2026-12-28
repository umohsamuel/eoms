"use client";

import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { RequestGlyph } from "@/components/domain/status";
import { Panel } from "@/components/ui/panel";
import { requestRoute } from "@/constants/routes";
import { formatClock } from "@/lib/format";
import type { Life } from "@/lib/request-life";
import { recentActivity, type Activity } from "./insights";

const SHOWN = 8;

export function ActivityFeed({ lives }: { lives: Life[] }) {
  const activity = useMemo(() => recentActivity(lives, SHOWN), [lives]);
  return (
    <Panel title="Just happened">
      <ol className="mt-3">
        {activity.map((entry) => (
          <li key={entry.key} className="feed-row">
            <Link
              href={requestRoute(entry.item.id)}
              className="-mx-3 flex items-center gap-3.5 rounded-inner px-3 py-2 leading-snug transition-colors hover:bg-well"
            >
              <RequestGlyph status={entry.status} />
              <span className="min-w-0 flex-1 sm:truncate">{describe(entry)}</span>
              <time
                dateTime={new Date(entry.time).toISOString()}
                className="text-sm text-soft tabular-nums"
              >
                {formatClock(entry.time)}
              </time>
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function describe({ status, item }: Activity): ReactNode {
  const id = <span className="whitespace-nowrap">{item.id}</span>;
  switch (status) {
    case "pending":
      return `${item.customer} asked for a ${item.service.toLowerCase()}`;
    case "accepted":
      return (
        <>
          {item.provider?.name} took {id}
        </>
      );
    case "completed":
      return (
        <>
          {item.provider?.name} completed {id}
        </>
      );
    case "cancelled":
      return <>{id} was cancelled</>;
  }
}
