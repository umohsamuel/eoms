import clsx from "clsx";
import type { CSSProperties } from "react";

/** A 5 by 7 dot-matrix font, limited to the characters the interface spells out. */
const FONT: Record<string, string[]> = {
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": [".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
  "-": ["...", "...", "...", "###", "...", "...", "..."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
};
const ROWS = 7;

/** Columns a text needs, counting the empty one between characters. */
export function dotColumns(text: string): number {
  return [...text].reduce((sum, character) => sum + (FONT[character]?.[0].length ?? 0) + 1, -1);
}

type Props = {
  text: string;
  className?: string;
  delay?: number;
  /** Off shows the empty cells, ready for the text to flip in. */
  lit?: boolean;
};

/**
 * Text on a flip-dot display. When the text changes, only the discs that differ
 * turn over. Decorative: pair it with real text for assistive technology.
 */
export function DotText({ text, className, delay = 0, lit = true }: Props) {
  const characters = [...text];
  const columns = dotColumns(text);
  // Numbers grow to the left, so counting from the right keeps "9" to "10" to one new digit.
  const numeric = /^\d+$/.test(text);
  const starts = characters.map((_, index) =>
    index === 0 ? 0 : dotColumns(characters.slice(0, index).join("")) + 1,
  );

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${columns} ${ROWS}`}
      className={clsx("block overflow-visible", className)}
      style={{ aspectRatio: `${columns} / ${ROWS}` }}
    >
      {characters.map((character, index) => (
        <g
          key={numeric ? characters.length - index : index}
          transform={`translate(${starts[index]} 0)`}
        >
          {FONT[character]?.flatMap((row, y) =>
            [...row].map((cell, x) => (
              <circle
                key={`${x}-${y}`}
                className="dot"
                data-on={lit ? cell === "#" : undefined}
                cx={x + 0.5}
                cy={y + 0.5}
                r={0.41}
                style={{ "--i": starts[index] + x + delay } as CSSProperties}
              />
            )),
          )}
        </g>
      ))}
    </svg>
  );
}

/** A count on the display, with the same number as text for screen readers. */
export function DotNumber({
  value,
  className,
  testId,
}: {
  value: number;
  className?: string;
  testId?: string;
}) {
  return (
    <span className="inline-block" data-testid={testId}>
      <span className="sr-only">{value}</span>
      <DotText text={String(value)} className={className} />
    </span>
  );
}
