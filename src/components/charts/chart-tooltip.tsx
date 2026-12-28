import type { CSSProperties } from "react";
import { Swatch, type Series } from "./swatch";

type Props = {
  title: string;
  rows: { series: Series; value: number }[];
  /** Where the tooltip points, from 0 to 1 across the chart. */
  position: number;
};

export function ChartTooltip({ title, rows, position }: Props) {
  return (
    <div className="chart-tooltip" style={{ "--at": position } as CSSProperties}>
      <p className="mb-0.5 text-soft tabular-nums">{title}</p>
      {rows.map(({ series, value }) => (
        <p key={series.label} className="flex items-center gap-2">
          <Swatch series={series} mark="line" />
          <span className="min-w-4 font-semibold tabular-nums">{value}</span>
          <span className="text-soft">{series.label}</span>
        </p>
      ))}
    </div>
  );
}
