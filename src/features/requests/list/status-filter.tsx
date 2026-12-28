"use client";

import clsx from "clsx";
import { RequestGlyph } from "@/components/domain/status";
import { QueryError } from "@/components/ui/error-state";
import { REQUEST_STATUS_LABELS, REQUEST_STATUSES } from "@/constants/requests";
import { useRequestSummary } from "@/hooks/use-requests";
import type { RequestListQuery } from "@/types/requests";

type Status = RequestListQuery["status"];
type Props = { value: Status; onChange: (status: Status) => void };

export function StatusFilter({ value, onChange }: Props) {
  const summary = useRequestSummary();
  const { data } = summary;
  const total = data && REQUEST_STATUSES.reduce((sum, status) => sum + data[status], 0);

  return (
    <>
      <fieldset className="filters">
        <legend className="sr-only">Status</legend>
        {(["all", ...REQUEST_STATUSES] as const).map((status) => (
          <label
            key={status}
            className={clsx("filter-pill", `filter-${status}`)}
            data-checked={status === value || undefined}
          >
            <input
              type="radio"
              name="status"
              value={status}
              checked={status === value}
              onChange={() => onChange(status)}
              className="sr-only"
            />
            {status !== "all" && <RequestGlyph status={status} />}
            <span className="filter-label">
              {status === "all" ? "All" : REQUEST_STATUS_LABELS[status]}
            </span>{" "}
            <span className="filter-count" data-testid={`count-${status}`}>
              {(status === "all" ? total : data?.[status]) ?? "–"}
            </span>
          </label>
        ))}
      </fieldset>
      {!data && (
        <QueryError query={summary} subject="Request counts" className="order-last w-full" />
      )}
    </>
  );
}
