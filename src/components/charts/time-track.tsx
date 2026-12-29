"use client";

import { memo } from "react";
import { Bar, BarChart, BarStack, ReferenceLine, XAxis, YAxis } from "recharts";

type Props = {
  color: string;
  /** Where the stretch begins and ends. */
  from: number;
  to: number;
  /** The usual value. What lies beyond it stands out, if `split` is set. */
  mark?: number;
  split?: boolean;
  /** The end of the scale, which every row of a list shares. */
  top: number;
};

/** A stretch of time on a scale, with a mark for what is usual. The text beside it says the same. */
export const TimeTrack = memo(function TimeTrack({ color, from, to, mark, split = false, top }: Props) {
  const faintUntil = split && mark !== undefined ? Math.max(from, Math.min(mark, to)) : from;
  const row = { before: from, faint: faintUntil - from, strong: to - faintUntil };
  return (
    <span aria-hidden className="track">
      <BarChart
        responsive
        accessibilityLayer={false}
        layout="vertical"
        data={[row]}
        barSize={8}
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        className="size-full"
      >
        <XAxis type="number" domain={[0, top]} allowDataOverflow hide />
        <YAxis type="category" hide />
        <BarStack radius={4}>
          <Bar dataKey="before" fill="none" isAnimationActive={false} />
          <Bar dataKey="faint" fill={color} fillOpacity={0.45} isAnimationActive={false} />
          <Bar dataKey="strong" fill={color} isAnimationActive={false} />
        </BarStack>
        {mark !== undefined && <ReferenceLine x={mark} stroke="var(--ink)" strokeWidth={3} />}
      </BarChart>
    </span>
  );
});
