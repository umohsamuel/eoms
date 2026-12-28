import clsx from "clsx";
import type { Route } from "next";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

export type Bar = {
  key: string;
  label: string;
  detail?: ReactNode;
  value: number;
  /** The value as it is written at the end of the row. */
  text: string;
  href?: Route;
};

/** Ranked horizontal bars, each with its name and value, so they need no axis. */
export function BarList({ bars, color }: { bars: Bar[]; color: string }) {
  const longest = Math.max(1, ...bars.map(({ value }) => value));
  return (
    <ol className="bar-list mt-4" style={{ "--series": color } as CSSProperties}>
      {bars.map(({ key, label, detail, value, text, href }, index) => {
        const content = (
          <>
            <span className="truncate">
              <span className={clsx("font-semibold", href && "link")}>{label}</span>
              {detail && <span className="ml-2 text-soft">{detail}</span>}
            </span>
            <span className="font-semibold tabular-nums">{text}</span>
            <span
              aria-hidden
              className="bar"
              style={{ width: `${(value / longest) * 100}%`, "--i": index } as CSSProperties}
            />
          </>
        );
        return (
          <li key={key}>
            {href ? (
              <Link href={href} className="bar-row">
                {content}
              </Link>
            ) : (
              <div className="bar-row">{content}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
