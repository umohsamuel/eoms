"use client";

import clsx from "clsx";
import { SECOND } from "@/constants/time";
import { useIsStale } from "@/hooks/use-now";
import { Age } from "./age";

/** How old a courier's location is, and whether that is too old to rely on. */
export function LastSeen({ at, className }: { at: string; className?: string }) {
  const stale = useIsStale(at);
  return (
    <p className={clsx(stale ? "font-medium" : "text-soft", className)}>
      {stale ? "Out of date, seen " : "Updated "}
      <Age at={at} step={SECOND} />
    </p>
  );
}
