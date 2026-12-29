import { Swatch, type Series } from "./swatch";

type Props = { title: string; rows: { series: Series; value: number }[] };

/** What a chart's tooltip shows. */
export function TooltipCard({ title, rows }: Props) {
  return (
    <div className="chart-tooltip">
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
