import { Pause, Play } from "lucide-react";
import { ChartTable } from "@/components/charts/chart-table";
import { Legend } from "@/components/charts/legend";
import { LineChart } from "@/components/charts/line-chart";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { MINUTE } from "@/constants/time";
import { formatClock } from "@/lib/format";
import type { OpenCount } from "./insights";
import { statusSeries } from "./status-series";
import type { Rewind } from "./use-rewind";

const PENDING = statusSeries("pending");
const ACCEPTED = statusSeries("accepted");
const LABEL_EVERY = 30 * MINUTE;
/** Leaves room for "Now" at the end of the axis. */
const LAST_LABEL = 0.86;
const TABLE_ROWS = 12;

export function OpenRequests({ history, rewind }: { history: OpenCount[]; rewind: Rewind }) {
  const last = history.length - 1;
  const { cursor, replaying } = rewind;
  const nameOf = (index: number) => (index === last ? "Now" : formatClock(history[index].time));
  const peak = Math.max(...history.map(({ pending }) => pending));

  return (
    <Panel
      title="Open requests, last 2 hours"
      note="Drag along the chart to go back in time."
      aside={
        <Button variant="secondary" onClick={replaying ? rewind.stop : rewind.play}>
          {replaying ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
          {replaying ? "Pause" : "Replay"}
        </Button>
      }
    >
      <Legend mark="line" series={[PENDING, ACCEPTED]} />
      <LineChart
        label={`Up to ${peak} requests were pending at once. Now ${describe(history[last])}.`}
        lines={[
          { ...PENDING, values: history.map(({ pending }) => pending) },
          { ...ACCEPTED, values: history.map(({ accepted }) => accepted) },
        ]}
        nameOf={nameOf}
        axis={axisLabels(history)}
        cursor={cursor}
      >
        <input
          type="range"
          className="chart-slider"
          aria-label="Time shown"
          aria-valuetext={`${nameOf(cursor)}, ${describe(history[cursor])}`}
          min={0}
          max={last}
          value={cursor}
          onChange={(event) => rewind.goTo(event.target.valueAsNumber)}
        />
      </LineChart>
      <ChartTable
        caption="Open requests, last 2 hours"
        head={["Time", PENDING.label, ACCEPTED.label]}
        rows={history
          .map(({ pending, accepted }, index) => [nameOf(index), pending, accepted])
          .filter((_, index) => (last - index) % (history.length / TABLE_ROWS) === 0)
          .reverse()}
      />
    </Panel>
  );
}

const describe = ({ pending, accepted }: OpenCount) => `${pending} pending, ${accepted} accepted`;

function axisLabels(history: OpenCount[]) {
  const last = history.length - 1;
  const labels = history.flatMap(({ time }, index) => {
    const isFirstAfterMark = index > 0 && slot(time) !== slot(history[index - 1].time);
    return isFirstAfterMark && index / last < LAST_LABEL
      ? [{ index, text: formatClock(slot(time) * LABEL_EVERY) }]
      : [];
  });
  return [...labels, { index: last, text: "Now" }];
}

const slot = (time: number) => Math.floor(time / LABEL_EVERY);
