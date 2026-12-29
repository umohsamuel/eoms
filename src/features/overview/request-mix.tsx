"use client";

import { useState } from "react";
import { ChartTable } from "@/components/charts/chart-table";
import { Legend } from "@/components/charts/legend";
import { StackedColumns } from "@/components/charts/stacked-columns";
import { Panel } from "@/components/ui/panel";
import { Segmented } from "@/components/ui/segmented";
import { REQUEST_STATUSES } from "@/constants/requests";
import { formatClock } from "@/lib/format";
import type { Life } from "@/lib/request-life";
import type { RequestSummary } from "@/types/requests";
import { countsByArrival, countsByService } from "./insights";
import { statusSeries } from "./status-series";

type Grouping = "arrival" | "service";

const GROUPINGS = [
  { value: "arrival", label: "Time" },
  { value: "service", label: "Service" },
] as const satisfies { value: Grouping; label: string }[];

const TITLES: Record<Grouping, string> = {
  arrival: "When requests came in",
  service: "What people asked for",
};
const NOTES: Record<Grouping, string> = {
  arrival: "Each column is a time of day.",
  service: "Each column is a service.",
};

/** Settled work at the bottom, so whatever still needs doing is on top. */
const STACK = ["completed", "cancelled", "accepted", "pending"] as const;
const SERIES = STACK.map((status) => statusSeries(status));

type Props = { lives: Life[]; time: number; now: number };

export function RequestMix({ lives, time, now }: Props) {
  const [grouping, setGrouping] = useState<Grouping>("arrival");
  const title = TITLES[grouping];
  const groups = group(grouping, lives, time, now);
  // Measured now, so the axis stays put while the overview goes back in time.
  const highest = Math.max(...group(grouping, lives, now, now).map(({ counts }) => total(counts)));

  return (
    <Panel
      title={title}
      note={NOTES[grouping]}
      aside={
        <Segmented label="Group requests by" options={GROUPINGS} value={grouping} onChange={setGrouping} />
      }
    >
      <Legend mark="block" series={REQUEST_STATUSES.map((status) => statusSeries(status))} />
      <StackedColumns
        key={grouping}
        label={`${title}: ${groups.map(({ name, counts }) => `${name} ${total(counts)}`).join(", ")}`}
        series={SERIES}
        columns={groups.map(({ counts, ...names }) => ({
          ...names,
          values: STACK.map((status) => counts[status]),
        }))}
        highest={highest}
        skipNames={grouping === "arrival"}
      />
      <ChartTable
        caption={title}
        head={[grouping === "arrival" ? "From" : "Service", ...REQUEST_STATUSES.map((status) => statusSeries(status).label)]}
        rows={groups.map(({ name, counts }) => [name, ...REQUEST_STATUSES.map((status) => counts[status])])}
      />
    </Panel>
  );
}

function group(grouping: Grouping, lives: Life[], time: number, now: number) {
  if (grouping === "service") {
    return countsByService(lives, time).map(({ service, counts }) => ({
      name: service,
      title: service,
      counts,
    }));
  }
  return countsByArrival(lives, time, now).map(({ start, end, counts }) => ({
    name: formatClock(start),
    title: `${formatClock(start)} to ${formatClock(end)}`,
    counts,
  }));
}

const total = (counts: RequestSummary) => STACK.reduce((sum, status) => sum + counts[status], 0);
