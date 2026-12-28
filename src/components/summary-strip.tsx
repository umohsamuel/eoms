"use client";

import clsx from "clsx";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { REQUEST_STATUS_APPEARANCE } from "@/components/ui/status-badge";
import { useRequestSummary } from "@/hooks/use-operations";
import { REQUEST_STATUSES, type RequestListQuery } from "@/lib/contracts";

type Props = {
  selected: RequestListQuery["status"];
  onSelect: (status: RequestListQuery["status"]) => void;
};

/** Counts for the whole queue. Choosing one filters the list; choosing it again clears the filter. */
export function SummaryStrip({ selected, onSelect }: Props) {
  const { data, error, isFetching, refetch } = useRequestSummary();

  if (error && !data) {
    return (
      <div className="mt-5">
        <ErrorState
          title="Request counts did not load"
          message={error.message}
          onRetry={() => refetch()}
          retrying={isFetching}
        />
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Requests by status"
      className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-4"
    >
      {REQUEST_STATUSES.map((status) => {
        const { label, icon: Icon, className } = REQUEST_STATUS_APPEARANCE[status];
        const active = selected === status;
        return (
          <button
            key={status}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(active ? "all" : status)}
            className={clsx(
              "flex items-center gap-4 px-4 py-4 text-left -outline-offset-4 sm:px-5",
              active ? "bg-brand-soft" : "bg-surface hover:bg-canvas",
            )}
          >
            <span className={clsx("rounded-full p-2.5 max-sm:hidden", className)}>
              <Icon aria-hidden className="size-5" />
            </span>
            <span>
              <span className="block text-sm text-muted">{label}</span>
              {data ? (
                <span className="block text-2xl font-semibold" data-testid={`count-${status}`}>
                  {data[status]}
                </span>
              ) : (
                <Skeleton className="mt-1 h-7 w-10" />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
