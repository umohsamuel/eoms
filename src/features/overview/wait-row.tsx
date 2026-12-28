import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  minutes: number;
  title: string;
  detail: string;
  /** Said only where something is out of the ordinary. */
  warning?: ReactNode;
  href?: Route;
  track: ReactNode;
};

/** A wait in large figures, whose it is, and how it compares. */
export function WaitRow({ minutes, title, detail, warning, href, track }: Props) {
  const content = (
    <>
      <span className="tabular-nums">
        <span className="display text-lead">{minutes < 1 ? "<1" : Math.floor(minutes)}</span>
        <span className="text-sm text-soft"> min</span>
      </span>
      <span className="min-w-0">
        <span className="flex items-center justify-between gap-3">
          <span className={href ? "link truncate font-semibold" : "font-semibold"}>{title}</span>
          {warning}
        </span>
        <span className="block truncate text-sm text-soft">{detail}</span>
        {track}
      </span>
    </>
  );
  return (
    <li>
      {href ? (
        <Link href={href} className="wait-row">
          {content}
        </Link>
      ) : (
        <div className="wait-row">{content}</div>
      )}
    </li>
  );
}
