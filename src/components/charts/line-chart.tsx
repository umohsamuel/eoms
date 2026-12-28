"use client";

import { useState, type ReactNode } from "react";
import { ChartTooltip } from "./chart-tooltip";
import { Plot } from "./plot";
import { seriesStyle, type Series } from "./swatch";
import { ticksUpTo } from "./ticks";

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

/** Counts over time. A count holds until the next change, so the lines are steps, not slopes. */
export function LineChart({ label, lines, nameOf, axis, cursor, children }: Props) {
  const [pointed, setPointed] = useState<number | null>(null);
  const last = lines[0].values.length - 1;
  const ticks = ticksUpTo(Math.max(...lines.flatMap(({ values }) => values)));
  const top = ticks.at(-1)!;
  const across = (index: number) => ({ left: `${(index / last) * 100}%` });

  return (
    <div>
      <Plot
        label={label}
        ticks={ticks}
        controls={children}
        onPoint={(position) => setPointed(position === null ? null : Math.round(position * last))}
      >
        <svg viewBox={`0 0 ${last} ${top}`} preserveAspectRatio="none" className="line-chart">
          {lines.map((line) => {
            const path = stepPath(line.values, top);
            return (
              <g key={line.label} style={seriesStyle(line)}>
                <path className="line-wash" d={`${path}V${top}H0Z`} />
                <path className="line" d={path} />
              </g>
            );
          })}
        </svg>
        <span className="plot-later" style={across(cursor)} />
        <span className="plot-cursor" style={across(cursor)} />
        {lines.map((line) => (
          <span
            key={line.label}
            className="plot-dot"
            style={{
              ...seriesStyle(line),
              ...across(cursor),
              bottom: `${(line.values[cursor] / top) * 100}%`,
            }}
          />
        ))}
        {pointed !== null && (
          <>
            <span className="plot-crosshair" style={across(pointed)} />
            <ChartTooltip
              title={nameOf(pointed)}
              position={pointed / last}
              rows={lines.map((line) => ({ series: line, value: line.values[pointed] }))}
            />
          </>
        )}
      </Plot>
      <div aria-hidden className="line-names">
        {axis.map(({ index, text }) => (
          <span key={index} style={across(index)}>
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}

const stepPath = (values: number[], top: number) =>
  values.map((value, x) => (x === 0 ? `M0 ${top - value}` : `H${x}V${top - value}`)).join("");
