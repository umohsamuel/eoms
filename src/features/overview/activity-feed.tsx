"use client";

import Link from "next/link";
import { useMemo } from "react";
import { RequestGlyph } from "@/components/domain/status";
import { requestRoute } from "@/constants/routes";
import { formatClock } from "@/lib/format";
import { recentActivity, type Activity, type Life } from "@/lib/insights";

const SHOWN = 10;

export function ActivityFeed({ lives }: { lives: Life[] }) {
  const activity = useMemo(() => recentActivity(lives, SHOWN), [lives]);
  return (
    <section aria-labelledby="activity-title" className="panel p-6 sm:p-7">
      <h2 id="activity-title" className="title">
        Just happened
      </h2>
      <ol className="mt-4">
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
    </section>
  );
}

function describe({ status, item }: Activity): string {
  switch (status) {
    case "pending":
      return `${item.customer} asked for a ${item.service.toLowerCase()}`;
    case "accepted":
      return `${item.provider?.name} took ${item.id}`;
    case "completed":
      return `${item.provider?.name} completed ${item.id}`;
    case "cancelled":
      return `${item.id} was cancelled`;
  }
}
