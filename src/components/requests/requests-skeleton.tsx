import type { CSSProperties } from "react";
import { Loading, Skeleton } from "@/components/ui/feedback";

/** About as wide as "All", "Pending", "Accepted", "Completed" and "Cancelled" with their counts. */
const PILL_WIDTHS = ["5rem", "8.75rem", "9rem", "10rem", "9.5rem"];

const COLUMNS = ["id", "customer", "provider", "status", "createdAt", "updatedAt"];

/** Rows of the same height as the real ones, so nothing moves when they arrive. */
export function SkeletonRows({ count }: { count: number }) {
  return Array.from({ length: count }, (_, row) => (
    <tr key={row} role="row" className="loading">
      {COLUMNS.map((column) => (
        <td key={column} role="cell" data-column={column}>
          <span className="flex h-[1lh] items-center">
            <Skeleton index={row} className={column === "customer" ? "h-4 w-32" : "h-4 w-20"} />
          </span>
          {column !== "provider" && column !== "status" && (
            <span className="flex h-[1lh] items-center text-sm">
              <Skeleton
                index={row}
                className={column === "customer" ? "h-3 w-44 max-w-full" : "h-3 w-14"}
              />
            </span>
          )}
        </td>
      ))}
    </tr>
  ));
}

export function RequestsSkeleton() {
  return (
    <Loading label="Loading requests…">
      <div className="@container [--skeleton-surface:var(--ground)]">
        <div className="display pt-2 pb-6 text-[clamp(2.75rem,6vw,5.5rem)] sm:pt-4 sm:pb-8">
          <Skeleton className="h-[1lh] w-[4.3em] max-w-full" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="filters">
            {PILL_WIDTHS.map((width, index) => (
              <Skeleton
                key={index}
                index={index + 1}
                className="filter-placeholder"
                style={{ "--width": width } as CSSProperties}
              />
            ))}
          </div>
          <Skeleton index={6} className="h-11 min-w-64 flex-1 rounded-full lg:max-w-88" />
        </div>
      </div>
      <div className="panel mt-5 p-3 sm:p-4">
        <table role="presentation" className="requests-table">
          <thead>
            <tr>
              {COLUMNS.map((column, index) => (
                <th key={column} data-column={column}>
                  <span className="sort-button">
                    <Skeleton index={index} className="h-3 w-16" />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <SkeletonRows count={10} />
          </tbody>
        </table>
      </div>
    </Loading>
  );
}
