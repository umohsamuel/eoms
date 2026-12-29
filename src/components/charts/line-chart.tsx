"use client";

import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AXIS_TEXT, ChartFrame, PlotOverlay } from "./chart-frame";
import type { Series } from "./swatch";
import { TooltipCard } from "./tooltip-card";

type Props = {
  /** What the chart shows, in a sentence. */
  label: string;
  lines: (Series & { values: number[] })[];
  /** The name of each position along the chart, for the tooltip. */
  nameOf: (index: number) => string;
  axis: { index: number; text: string }[];
  /** The position to mark. What comes after it is faded. */
  cursor: number;
  /** Controls to lay over the lines. */
  children?: ReactNode;
};

const MARGIN = { top: 14, right: 16, bottom: 0, left: 0 };

/** Counts over time. A count holds until the next change, so the lines are steps, not slopes. */
export function LineChart({ label, lines, nameOf, axis, cursor, children }: Props) {
  const last = lines[0].values.length - 1;
  const points = lines[0].values.map((_, index) => ({
    index,
    values: lines.map(({ values }) => values[index]),
  }));
  const names = new Map(axis.map(({ index, text }) => [index, text]));

  return (
    <ChartFrame label={label} className="chart-from-left">
      {(overlay) => (
        <AreaChart responsive accessibilityLayer={false} data={points} margin={MARGIN} className="size-full">
          <CartesianGrid vertical={false} />
          <XAxis
            type="number"
            dataKey="index"
            domain={[0, last]}
            ticks={[...names.keys()]}
            interval={0}
            tick={AXIS_TEXT}
            tickFormatter={(index: number) => names.get(index) ?? ""}
          />
          <YAxis width={24} allowDecimals={false} tick={AXIS_TEXT} />
          <Tooltip
            isAnimationActive={false}
            content={({ active, label: index }) =>
              active && typeof index === "number" ? (
                <TooltipCard
                  title={nameOf(index)}
                  rows={lines.map((line) => ({ series: line, value: line.values[index] }))}
                />
              ) : null
            }
          />
          {lines.map((line, position) => (
            <Area
              key={line.label}
              type="stepAfter"
              dataKey={({ values }: (typeof points)[number]) => values[position]}
              name={line.label}
              stroke={line.color}
              strokeWidth={2}
              fill={line.color}
              fillOpacity={0.12}
              activeDot={false}
              isAnimationActive={false}
            />
          ))}
          {cursor < last && (
            <ReferenceArea x1={cursor} x2={last} fill="var(--panel)" fillOpacity={0.72} zIndex={300} />
          )}
          <ReferenceLine x={cursor} stroke="var(--ink)" strokeWidth={2} label={CursorHandle} />
          {lines.map((line) => (
            <ReferenceDot
              key={line.label}
              x={cursor}
              y={line.values[cursor]}
              r={5}
              fill={line.color}
              stroke="var(--panel)"
              strokeWidth={2}
            />
          ))}
          <PlotOverlay target={overlay}>{children}</PlotOverlay>
        </AreaChart>
      )}
    </ChartFrame>
  );
}

function CursorHandle({ viewBox }: { viewBox?: object }) {
  const { x = 0, y = 0 } = (viewBox ?? {}) as { x?: number; y?: number };
  return <circle cx={x} cy={y - 6} r={7} className="chart-handle" />;
}
