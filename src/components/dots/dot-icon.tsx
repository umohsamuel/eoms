import clsx from "clsx";
import type { CSSProperties } from "react";

/** Two frames per icon: at rest, and what the discs flip to while it is pointed at. */
const ICONS = {
  overview: [
    [".......", ".....#.", ".....#.", "...#.#.", "...#.#.", ".#.#.#.", ".#.#.#."],
    [".......", ".#.....", ".#.....", ".#...#.", ".#.#.#.", ".#.#.#.", ".#.#.#."],
  ],
  requests: [
    [".......", "#.#####", ".......", "#.###..", ".......", "#.####.", "......."],
    [".......", "#.###..", ".......", "#.#####", ".......", "#.##...", "......."],
  ],
  live: [
    [".......", "..###..", ".#...#.", ".#.#.#.", ".#...#.", "..###..", "......."],
    [".#####.", "#.....#", "#.....#", "#..#..#", "#.....#", "#.....#", ".#####."],
  ],
  providers: [
    ["..##...", "..##...", ".####..", "#.##.#.", "..##...", ".#..#..", ".#..#.."],
    ["...##..", "...##..", "..####.", ".#.##.#", "...##..", "..#.#..", ".#...#."],
  ],
} as const;

export type DotIconName = keyof typeof ICONS;

export function DotIcon({ name, className }: { name: DotIconName; className?: string }) {
  const [rest, hover] = ICONS[name];
  return (
    <svg aria-hidden viewBox="0 0 7 7" className={clsx("dot-icon size-[1.375rem] shrink-0", className)}>
      {rest.flatMap((row, y) =>
        [...row].map((cell, x) => {
          const atRest = cell === "#";
          const onHover = hover[y][x] === "#";
          if (!atRest && !onHover) return null;
          return (
            <circle
              key={`${x}-${y}`}
              cx={x + 0.5}
              cy={y + 0.5}
              r={0.42}
              data-frame={atRest && onHover ? undefined : atRest ? "rest" : "hover"}
              style={{ "--i": x + y } as CSSProperties}
            />
          );
        }),
      )}
    </svg>
  );
}
