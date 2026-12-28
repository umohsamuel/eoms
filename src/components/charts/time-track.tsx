import type { CSSProperties } from "react";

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
export function TimeTrack({ color, from, to, mark, split = false, top }: Props) {
  const across = (value: number) => `${(Math.min(value, top) / top) * 100}%`;
  const beyond = split && mark !== undefined && to > mark ? mark : null;
  return (
    <span aria-hidden className="track" style={{ "--series": color } as CSSProperties}>
      <span
        className="track-stretch"
        data-faint={(split && mark !== undefined) || undefined}
        style={{ left: across(from), width: across(to - from) }}
      />
      {beyond !== null && (
        <span className="track-stretch" style={{ left: across(beyond), width: across(to - beyond) }} />
      )}
      {mark !== undefined && <span className="track-mark" style={{ left: across(mark) }} />}
    </span>
  );
}
