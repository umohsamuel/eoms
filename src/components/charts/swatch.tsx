import type { CSSProperties } from "react";

export type Series = { label: string; color: string; hollow?: boolean };

export const seriesStyle = ({ color }: Series) => ({ "--series": color }) as CSSProperties;

/** Shows which series a name belongs to, in the shape that the series has in the chart. */
export function Swatch({ series, mark }: { series: Series; mark: "line" | "block" }) {
  return (
    <span
      aria-hidden
      className={`swatch-${mark}`}
      data-hollow={series.hollow || undefined}
      style={seriesStyle(series)}
    />
  );
}
