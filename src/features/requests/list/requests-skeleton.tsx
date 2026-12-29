import type { CSSProperties } from "react";
import { Loading, Skeleton } from "@/components/ui/skeleton";

const PILL_WIDTHS = ["5rem", "8.75rem", "9rem", "10rem", "9.5rem"];

const COLUMNS = ["id", "customer", "provider", "status", "createdAt", "updatedAt"];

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
      <div className="@container">
        <div className="display pt-2 pb-6 text-page">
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
          <div className="flex flex-1 justify-end gap-2">
            <Skeleton index={6} className="h-11 min-w-64 flex-1 rounded-full lg:max-w-88" />
            <Skeleton index={7} className="h-11 w-11 rounded-full sm:w-34" />
          </div>
        </div>
      </div>
      <div className="panel mt-4 p-1 sm:p-3">
        <div className="sort-menu">
          <Skeleton className="h-control w-56 rounded-full" />
        </div>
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
