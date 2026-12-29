"use client";

import clsx from "clsx";
import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePlotArea } from "recharts";

/** Recharts sets the colour of its labels inline, so a stylesheet cannot. */
export const AXIS_TEXT = { fill: "var(--ink-soft)" };

type Props = {
  /** What the chart shows, in a sentence. */
  label: string;
  className?: string;
  /** Gets the element for controls that lie on top of the chart. */
  children: (overlay: HTMLElement | null) => ReactNode;
};

/** Gives a chart its size and its description. */
export function ChartFrame({ label, className, children }: Props) {
  const [overlay, setOverlay] = useState<HTMLElement | null>(null);
  return (
    <div className={clsx("chart", className)}>
      <div role="img" aria-label={label} className="size-full">
        {children(overlay)}
      </div>
      <div ref={setOverlay} />
    </div>
  );
}

/**
 * Belongs inside a chart. Lays controls over the plot, outside the picture, where screen readers
 * can reach them. React still passes their pointer events on to the chart, so its tooltip works.
 */
export function PlotOverlay({ target, children }: { target: HTMLElement | null; children: ReactNode }) {
  const area = usePlotArea();
  if (!target || !area) return null;
  const { x, y, width, height } = area;
  return createPortal(
    <div className="absolute" style={{ left: x, top: y, width, height }}>
      {children}
    </div>,
    target,
  );
}
