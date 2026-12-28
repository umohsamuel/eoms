import { Swatch, type Series } from "./swatch";

export function Legend({ series, mark }: { series: Series[]; mark: "line" | "block" }) {
  return (
    <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {series.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <Swatch series={item} mark={mark} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
