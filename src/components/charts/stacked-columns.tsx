"use client";

import { useState, type CSSProperties } from "react";
import { ChartTooltip } from "./chart-tooltip";
import { Plot } from "./plot";
import { seriesStyle, type Series } from "./swatch";
import { ticksUpTo } from "./ticks";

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
};

export function StackedColumns({ label, series, columns, highest }: Props) {
  const [pointed, setPointed] = useState<number | null>(null);
  const ticks = ticksUpTo(highest);
  const top = ticks.at(-1)!;
  const column = pointed === null ? undefined : columns[pointed];

  return (
    <div>
      <Plot
        label={label}
        ticks={ticks}
        onPoint={(position) =>
          setPointed(
            position === null
              ? null
              : Math.min(columns.length - 1, Math.floor(position * columns.length)),
          )
        }
      >
        <div className="columns">
          {columns.map(({ name, values }, index) => (
            <div key={name} data-pointed={index === pointed || undefined}>
              <div
                className="column"
                style={
                  {
                    height: `${(values.reduce((sum, value) => sum + value, 0) / top) * 100}%`,
                    "--i": index,
                  } as CSSProperties
                }
              >
                {series.map(
                  (item, part) =>
                    values[part] > 0 && (
                      <span
                        key={item.label}
                        data-hollow={item.hollow || undefined}
                        style={{ ...seriesStyle(item), flexGrow: values[part] }}
                      />
                    ),
                )}
              </div>
            </div>
          ))}
        </div>
        {column && pointed !== null && (
          <ChartTooltip
            title={column.title}
            position={(pointed + 0.5) / columns.length}
            rows={series
              .map((item, part) => ({ series: item, value: column.values[part] }))
              .filter(({ value }) => value > 0)
              .reverse()}
          />
        )}
      </Plot>
      <div aria-hidden className="column-names">
        {columns.map(({ name }) => (
          <span key={name}>
            <b>{name}</b>
          </span>
        ))}
      </div>
    </div>
  );
}
