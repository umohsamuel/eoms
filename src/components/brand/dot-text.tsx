import clsx from "clsx";
import type { CSSProperties } from "react";

/** Only the characters that the brand uses: EOMS, 404 and 500. */
const FONT: Record<string, string[]> = {
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
};
const ROWS = 7;
const COLUMNS = 5;
const GAP = 1;

export const dotColumns = (text: string) => text.length * (COLUMNS + GAP) - GAP;

export function DotText({ text, className }: { text: string; className?: string }) {
  const columns = dotColumns(text);
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${columns} ${ROWS}`}
      className={clsx("block overflow-visible", className)}
      style={{ aspectRatio: `${columns} / ${ROWS}` }}
    >
      {[...text].map((character, index) => {
        const start = index * (COLUMNS + GAP);
        return FONT[character].map((row, y) =>
          [...row].map((cell, x) => (
            <circle
              key={`${start + x}-${y}`}
              className="dot"
              data-on={cell === "#"}
              cx={start + x + 0.5}
              cy={y + 0.5}
              r={0.41}
              style={{ "--i": start + x } as CSSProperties}
            />
          )),
        );
      })}
    </svg>
  );
}
