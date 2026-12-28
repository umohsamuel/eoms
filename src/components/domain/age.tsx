"use client";

import { SECOND } from "@/constants/time";
import { useNow } from "@/hooks/use-now";
import { formatAge } from "@/lib/format";

/** "2m ago", counting up by itself. */
export function Age({ at, step = 5 * SECOND }: { at: string; step?: number }) {
  return formatAge(Math.max(0, useNow(step) - Date.parse(at)));
}
