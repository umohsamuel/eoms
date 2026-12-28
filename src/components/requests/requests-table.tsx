"use client";

import {
  createColumnHelper,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import clsx from "clsx";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { RequestStatusBadge } from "@/components/ui/status";
import { useNow } from "@/hooks/use-now";
import { useRequestList } from "@/hooks/use-operations";
import type { RequestListQuery, RequestSortField, ServiceRequest } from "@/lib/contracts";
import { formatAge, formatClock, formatDay } from "@/lib/format";
import { Pagination } from "./pagination";
import { SkeletonRows } from "./requests-skeleton";

const features = tableFeatures({ rowSortingFeature, rowPaginationFeature });
const column = createColumnHelper<typeof features, ServiceRequest>();
const NO_ROWS: ServiceRequest[] = [];

// Column IDs double as the API's sort fields.
const columns = column.columns([
  column.accessor("id", {
    header: "Request",
    cell: ({ row: { original } }) => (
      <Lines below={original.service}>
        <Link
          href={`/requests/${original.id}`}
          prefetch={false}
          className="rounded-sm font-semibold tabular-nums underline-offset-4 hover:underline"
        >
          {original.id}
        </Link>
      </Lines>
    ),
  }),
  column.accessor("customer", {
    header: "Customer",
    cell: ({ row: { original } }) => (
      <Lines below={`${original.pickup.label} to ${original.destination.label}`}>
        {original.customer}
      </Lines>
    ),
  }),
  column.accessor((request) => request.provider?.name ?? null, {
    id: "provider",
    header: "Provider",
    cell: ({ getValue }) => getValue() ?? <span className="text-soft">Unassigned</span>,
  }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => <RequestStatusBadge key={getValue()} status={getValue()} />,
  }),
  column.accessor("createdAt", {
    header: "Created",
    cell: ({ getValue }) => (
      <Lines below={formatDay(getValue())}>
        <Clock iso={getValue()} />
      </Lines>
    ),
  }),
  column.accessor("updatedAt", {
    header: "Last update",
    cell: ({ getValue }) => (
      <Lines below={<Age iso={getValue()} />}>
        <Clock iso={getValue()} />
      </Lines>
    ),
  }),
]);

function Lines({ children, below }: { children: ReactNode; below: ReactNode }) {
  return (
    <>
      <span className="block font-medium">{children}</span>
      <span className="block truncate text-sm text-soft">{below}</span>
    </>
  );
}

function Clock({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} className="tabular-nums">
      {formatClock(iso)}
    </time>
  );
}

function Age({ iso }: { iso: string }) {
  return formatAge(useNow(5_000) - Date.parse(iso));
}

type Props = {
  query: RequestListQuery;
  onChange: (changes: Partial<RequestListQuery>) => void;
};

export function RequestsTable({ query, onChange }: Props) {
  const { data, error, isFetching, isPlaceholderData, refetch } = useRequestList(query);
  const highlight = useRef<HTMLDivElement>(null);
  const sorting: SortingState = [{ id: query.sort, desc: query.order === "desc" }];
  const pagination = {
    pageIndex: (data?.meta.page ?? query.page) - 1,
    pageSize: query.pageSize,
  };

  const table = useTable({
    features,
    columns,
    data: data?.data ?? NO_ROWS,
    getRowId: (request) => request.id,
    // The API filters, sorts and pages; the table only describes the current state.
    manualSorting: true,
    manualPagination: true,
    enableSortingRemoval: false,
    rowCount: data?.meta.totalItems ?? 0,
    state: { sorting, pagination },
    onSortingChange: (updater) => {
      const [next] = typeof updater === "function" ? updater(sorting) : updater;
      if (next) onChange({ sort: next.id as RequestSortField, order: next.desc ? "desc" : "asc" });
    },
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater(pagination) : updater;
      if (next.pageSize !== pagination.pageSize) onChange({ pageSize: next.pageSize });
      else onChange({ page: next.pageIndex + 1 });
    },
  });

  if (error && !data) {
    return (
      <ErrorState
        title="Requests did not load"
        message={error.message}
        onRetry={() => refetch()}
        retrying={isFetching}
        className="mt-5"
      />
    );
  }

  const filtered = query.search !== "" || query.status !== "all";

  /** One highlight glides between rows. It bypasses React: it moves with every pointer move. */
  const highlightRow = (target: EventTarget | null) => {
    const row = target instanceof Element ? target.closest<HTMLElement>("tbody tr[data-row]") : null;
    if (!highlight.current) return;
    highlight.current.style.opacity = row ? "1" : "0";
    if (!row) return;
    highlight.current.style.transform = `translateY(${row.offsetTop}px)`;
    highlight.current.style.height = `${row.offsetHeight}px`;
  };

  return (
    <section aria-label="Request list" className="panel mt-5 p-3 sm:p-4">
      {error && (
        <ErrorState
          title="This list could not be refreshed"
          message={`${error.message} You are seeing the last version that loaded.`}
          onRetry={() => refetch()}
          retrying={isFetching}
          className="mb-3"
        />
      )}
      <div className="relative">
        <div ref={highlight} aria-hidden className="row-highlight" />
        {/* Explicit roles: rows become stacked blocks on phones, which would drop the built-in ones. */}
        <table
          role="table"
          aria-label="Service requests"
          aria-busy={!data || isPlaceholderData}
          className={clsx("requests-table", isPlaceholderData && "opacity-55")}
          onPointerOver={(event) => highlightRow(event.target)}
          onPointerLeave={() => highlightRow(null)}
        >
          <thead role="rowgroup">
            {table.getHeaderGroups().map((group) => (
              <tr role="row" key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const Icon = sorted ? (sorted === "asc" ? ArrowUp : ArrowDown) : ChevronsUpDown;
                  return (
                    <th
                      key={header.id}
                      role="columnheader"
                      scope="col"
                      data-column={header.column.id}
                      aria-sort={
                        sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined
                      }
                    >
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className={clsx("sort-button", sorted && "is-sorted")}
                      >
                        <table.FlexRender header={header} />
                        <Icon aria-hidden className="size-3.5" />
                      </button>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody role="rowgroup">
            {data ? (
              table.getRowModel().rows.map((row, index) => (
                <tr
                  key={row.id}
                  role="row"
                  data-row
                  className="row-in"
                  style={{ "--i": index } as CSSProperties}
                  onClick={(event) => {
                    // The link is what assistive technology uses; the row is just a bigger target.
                    if (event.target instanceof Element && event.target.closest("a")) return;
                    event.currentTarget.querySelector("a")?.click();
                  }}
                >
                  {row.getAllCells().map((cell) => (
                    <td key={cell.id} role="cell" data-column={cell.column.id}>
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <SkeletonRows count={query.pageSize} />
            )}
          </tbody>
        </table>
      </div>
      {data?.data.length === 0 && (
        <EmptyState title={filtered ? "No requests match these filters" : "No requests yet"}>
          {filtered && (
            <Button variant="secondary" onClick={() => onChange({ search: "", status: "all" })}>
              Clear filters
            </Button>
          )}
        </EmptyState>
      )}
      <Pagination
        meta={data?.meta}
        pageSize={query.pageSize}
        disabled={isPlaceholderData}
        onPage={(page) => table.setPageIndex(page - 1)}
        onPageSize={(size) => table.setPageSize(size)}
      />
    </section>
  );
}
