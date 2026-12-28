import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { RequestGlyph } from "@/components/domain/status";
import { REQUEST_STATUS_LABELS, REQUEST_STATUSES } from "@/constants/requests";
import { requestsRoute } from "@/constants/routes";
import { formatDuration } from "@/lib/format";
import { countsAt, type Life } from "@/lib/request-life";
import type { RequestStatus } from "@/types/requests";
import { closedInLastHour, usualWait, waitingLongest } from "./insights";

/** The four counts, each in its status colour and with a line that puts it in context. */
export function StatusCards({ lives, time }: { lives: Life[]; time: number }) {
  const counts = countsAt(lives, time);
  return (
    <ul aria-label="Requests by status" className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {REQUEST_STATUSES.map((status, index) => (
        <li key={status} className="rise" style={{ "--i": index } as CSSProperties}>
          <Link href={requestsRoute({ status })} className="status-block stat-card group" data-status={status}>
            <span className="flex items-center gap-2.5 font-semibold">
              <RequestGlyph status={status} />
              {REQUEST_STATUS_LABELS[status]}
              <ArrowUpRight aria-hidden className="stat-arrow" />
            </span>
            <span className="stat-value display">
              <span key={counts[status]} data-testid={`count-${status}`}>
                {counts[status]}
              </span>
            </span>
            <span className="text-soft">{describe(status, lives, time)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function describe(status: RequestStatus, lives: Life[], time: number): string {
  if (status === "pending") {
    const [longest] = waitingLongest(lives, time);
    return longest ? `Longest wait ${formatDuration(time - longest.created)}` : "Nobody is waiting";
  }
  if (status === "accepted") {
    const minutes = usualWait(lives, time);
    return minutes === null ? "None so far" : `Usually accepted in ${Math.round(minutes)} min`;
  }
  return `${closedInLastHour(lives, status, time) || "None"} in the last hour`;
}
