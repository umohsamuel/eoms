import type { PointerEvent, ReactNode } from "react";

type Props = {
  label: string;
  ticks: number[];
  /** Reports where the pointer is, from 0 to 1 across the drawing area, or `null` once it left. */
  onPoint: (position: number | null) => void;
  /** Controls to lay over the drawing area. */
  controls?: ReactNode;
  children: ReactNode;
};

/** The frame of a chart: numbers on the left, with a hairline for each behind the marks. */
export function Plot({ label, ticks, onPoint, controls, children }: Props) {
  const top = ticks.at(-1)!;
  const height = (tick: number) => ({ bottom: `${(tick / top) * 100}%` });

  const report = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    onPoint(Math.min(1, Math.max(0, (event.clientX - left) / width)));
  };

  return (
    <div className="plot">
      <div aria-hidden className="plot-axis">
        {ticks.map((tick) => (
          <span key={tick} style={height(tick)}>
            {tick}
          </span>
        ))}
      </div>
      <div className="plot-area" onPointerMove={report} onPointerLeave={() => onPoint(null)}>
        <div role="img" aria-label={label} className="absolute inset-0">
          {ticks.map((tick) => (
            <i key={tick} className="plot-line" style={height(tick)} />
          ))}
          {children}
        </div>
        {controls}
      </div>
    </div>
  );
}
