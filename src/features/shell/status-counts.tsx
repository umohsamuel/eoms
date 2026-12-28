"use client";

import clsx from "clsx";
import Link from "next/link";
import { RequestGlyph } from "@/components/domain/status";
import { REQUEST_STATUS_LABELS, REQUEST_STATUSES } from "@/constants/requests";
import { requestsRoute } from "@/constants/routes";
import { useRequestSummary } from "@/hooks/use-requests";

/** The four counts in the top bar, shown wherever the page itself does not show them. */
export function StatusCounts({ shown }: { shown: boolean }) {
  const { data } = useRequestSummary();
  if (!data) return null;
  return (
    <ul
      aria-label="Requests by status"
      inert={!shown}
      className={clsx("docked-counts ml-6 flex gap-1 max-lg:hidden", shown && "is-shown")}
    >
      {REQUEST_STATUSES.map((status) => (
        <li key={status}>
          <Link
            href={requestsRoute({ status })}
            title={REQUEST_STATUS_LABELS[status]}
            className="flex h-9 items-center gap-2 rounded-full px-2.5 font-semibold transition-colors hover:bg-panel"
          >
            <RequestGlyph status={status} />
            <span className="sr-only">{REQUEST_STATUS_LABELS[status]}: </span>
            {data[status]}
          </Link>
        </li>
      ))}
    </ul>
  );
}
