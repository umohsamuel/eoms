"use client";

import Link from "next/link";
import { useMemo } from "react";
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
      <ol className="mt-4">
        {activity.map((entry) => (
          <li key={entry.key} className="feed-row">
            <Link
              href={requestRoute(entry.item.id)}
              className="-mx-3 flex items-center gap-3 rounded-inner px-3 py-2 transition-colors hover:bg-well"
            >
              <RequestGlyph status={entry.status} />
              <span className="min-w-0 flex-1 sm:truncate">{describe(entry)}</span>
              <span className="link font-semibold tabular-nums">{entry.item.id}</span>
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

function describe({ status, item }: Activity): string {
  switch (status) {
    case "pending":
      return `${item.customer} asked for a ${item.service.toLowerCase()}`;
    case "accepted":
      return `${item.provider?.name} accepted a job`;
    case "completed":
      return `${item.provider?.name} completed a job`;
    case "cancelled":
      return `The request of ${item.customer} was cancelled`;
  }
}
