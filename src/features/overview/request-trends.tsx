"use client";

import { RotateCcw } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { HOUR } from "@/constants/time";
import { formatClock } from "@/lib/format";
import type { Life } from "@/lib/request-life";
import { openOverTime } from "./insights";
import { OpenRequests } from "./open-requests";
import { RequestMix } from "./request-mix";
import { StatusCards } from "./status-cards";
import { useRewind } from "./use-rewind";

const SPAN = 2 * HOUR;
const MINUTES_SHOWN = 120;

/** The counts and the charts, now or at the moment that someone picked in the chart. */
export function RequestTrends({ lives, now }: { lives: Life[]; now: number }) {
  const history = useMemo(() => openOverTime(lives, now - SPAN, now, MINUTES_SHOWN), [lives, now]);
  const rewind = useRewind(history);
  const time = rewind.moment ?? now;

  return (
    <>
      <StatusCards lives={lives} time={time} />
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <OpenRequests history={history} rewind={rewind} />
        <RequestMix lives={lives} time={time} now={now} />
      </div>
      {rewind.moment !== null && (
        <div className="rewind-note">
          <p>
            Counts and charts at{" "}
            <span className="font-semibold tabular-nums">{formatClock(rewind.moment)}</span>
          </p>
          <Button variant="quiet" onClick={rewind.backToNow}>
            <RotateCcw aria-hidden className="size-4" />
            Back to now
          </Button>
        </div>
      )}
    </>
  );
}
