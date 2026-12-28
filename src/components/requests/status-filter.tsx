"use client";

import clsx from "clsx";
import { ErrorState } from "@/components/ui/feedback";
import { REQUEST_STATUS_LABELS, RequestGlyph } from "@/components/ui/status";
import { useRequestSummary } from "@/hooks/use-operations";
import { REQUEST_STATUSES, type RequestListQuery } from "@/lib/contracts";

type Status = RequestListQuery["status"];
type Props = { value: Status; onChange: (status: Status) => void };

/** Filters the list by status. The counts cover every request, whatever the search says. */
export function StatusFilter({ value, onChange }: Props) {
  const { data, error, isFetching, refetch } = useRequestSummary();
  const total = data && REQUEST_STATUSES.reduce((sum, status) => sum + data[status], 0);

  return (
    <>
      <fieldset className="filters">
        <legend className="sr-only">Status</legend>
        {(["all", ...REQUEST_STATUSES] as const).map((status) => {
          const count = status === "all" ? total : data?.[status];
          return (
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
                {count ?? "–"}
              </span>
            </label>
          );
        })}
      </fieldset>
      {error && !data && (
        <ErrorState
          title="Request counts did not load"
          message={error.message}
          onRetry={() => refetch()}
          retrying={isFetching}
          className="order-last w-full"
        />
      )}
    </>
  );
}
