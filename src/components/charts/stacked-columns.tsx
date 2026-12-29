"use client";

import {
  Bar,
  BarChart,
  BarStack,
  CartesianGrid,
  getNiceTickValues,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type XAxisTickContentProps,
} from "recharts";
import { AXIS_TEXT, ChartFrame } from "./chart-frame";
import type { Series } from "./swatch";
import { TooltipCard } from "./tooltip-card";

export type Column = {
  name: string;
  /** The longer name in the tooltip. */
  title: string;
  /** One value per series, in the same order. */
  values: number[];
};

type Props = {
  /** What the chart shows, in a sentence. */
  label: string;
  /** From the bottom of each column to its top. */
  series: Series[];
  columns: Column[];
  /** The tallest column to leave room for. */
  highest: number;
  /** Whether a name may be left out where there is no room for all of them. */
  skipNames?: boolean;
};

const MARGIN = { top: 8, right: 0, bottom: 0, left: 0 };
const LINE_HEIGHT = 14;

export function StackedColumns({ label, series, columns, highest, skipNames = false }: Props) {
  const ticks = getNiceTickValues([0, Math.max(1, highest)], 5, false);
  return (
    <ChartFrame label={label} className="chart-from-bottom">
      {() => (
        <BarChart responsive accessibilityLayer={false} data={columns} margin={MARGIN} maxBarSize={24} className="size-full">
          <CartesianGrid vertical={false} />
          <XAxis dataKey="name" interval={skipNames ? "equidistantPreserveStart" : 0} height={40} tick={Name} />
          <YAxis width={24} ticks={ticks} domain={[0, ticks.at(-1)!]} tick={AXIS_TEXT} />
          <Tooltip
            isAnimationActive={false}
            cursor={{ fill: "var(--edge)", fillOpacity: 0.18 }}
            content={({ active, payload }) => {
              const column = payload?.[0]?.payload as Column | undefined;
              if (!active || !column) return null;
              const rows = series.map((item, part) => ({ series: item, value: column.values[part] }));
              return (
                <TooltipCard title={column.title} rows={rows.filter(({ value }) => value > 0).reverse()} />
              );
            }}
          />
          <BarStack radius={[4, 4, 0, 0]}>
            {series.map((item, part) => (
              <Bar
                key={item.label}
                dataKey={({ values }: Column) => values[part]}
                name={item.label}
                fill={item.color}
                shape={item.hollow ? HollowPart : Part}
                isAnimationActive={false}
              />
            ))}
          </BarStack>
        </BarChart>
      )}
    </ChartFrame>
  );
}

/** One part of a column, with a gap of 2 pixels to the next. */
function Part({ x, y, width, height, fill }: BarShapeProps) {
  return height > 0 ? <rect x={x} y={y} width={width} height={Math.max(1, height - 2)} fill={fill} /> : null;
}

function HollowPart({ x, y, width, height, fill }: BarShapeProps) {
  if (height <= 0) return null;
  return (
    <rect
      x={x + 0.75}
      y={y + 0.75}
      width={Math.max(0, width - 1.5)}
      height={Math.max(0.5, height - 3.5)}
      fill="none"
      stroke={fill}
      strokeWidth={1.5}
    />
  );
}

/** Puts each word on a line of its own, so that long names fit under a narrow column. */
function Name({ x, y, payload }: XAxisTickContentProps) {
  return (
    <text x={x} y={y} textAnchor="middle" className="chart-name">
      {String(payload.value)
        .split(" ")
        .map((word, line) => (
          <tspan key={line} x={x} dy={line === 0 ? 10 : LINE_HEIGHT}>
            {word}
          </tspan>
        ))}
    </text>
  );
}
