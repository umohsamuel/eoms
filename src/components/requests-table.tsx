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
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { RequestStatusBadge } from "@/components/ui/status-badge";
import { useRequestList } from "@/hooks/use-operations";
import {
  PAGE_SIZES,
  type RequestListQuery,
  type RequestSortField,
  type ServiceRequest,
} from "@/lib/contracts";
import { formatDateTime } from "@/lib/format";

const features = tableFeatures({ rowSortingFeature, rowPaginationFeature });
const column = createColumnHelper<typeof features, ServiceRequest>();
const NO_ROWS: ServiceRequest[] = [];

// Column IDs double as the API's sort fields.
const columns = column.columns([
  column.accessor("id", {
    header: "Request",
    cell: ({ getValue }) => (
      <Link
        href={`/requests/${getValue()}`}
        prefetch={false}
        className="inline-block py-1 font-mono font-medium text-brand underline underline-offset-2"
      >
        {getValue()}
      </Link>
    ),
  }),
  column.accessor("customer", { header: "Customer" }),
  column.accessor((request) => request.provider?.name ?? null, {
    id: "provider",
    header: "Provider",
    cell: ({ getValue }) => getValue() ?? <span className="text-muted">Unassigned</span>,
  }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => <RequestStatusBadge status={getValue()} />,
  }),
  column.accessor("createdAt", {
    header: "Created",
    cell: ({ getValue }) => <Timestamp iso={getValue()} />,
  }),
  column.accessor("updatedAt", {
    header: "Last updated",
    cell: ({ getValue }) => <Timestamp iso={getValue()} />,
  }),
]);

function Timestamp({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} className="tabular-nums">
      {formatDateTime(iso)}
    </time>
  );
}

type Props = {
  query: RequestListQuery;
  onChange: (changes: Partial<RequestListQuery>) => void;
};

export function RequestsTable({ query, onChange }: Props) {
  const { data, error, isFetching, isPlaceholderData, refetch } = useRequestList(query);
  const sorting: SortingState = [{ id: query.sort, desc: query.order === "desc" }];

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
    state: {
      sorting,
      pagination: { pageIndex: (data?.meta.page ?? query.page) - 1, pageSize: query.pageSize },
    },
    onSortingChange: (updater) => {
      const [next] = typeof updater === "function" ? updater(sorting) : updater;
      if (next) onChange({ sort: next.id as RequestSortField, order: next.desc ? "desc" : "asc" });
    },
    onPaginationChange: (updater) => {
      const current = { pageIndex: (data?.meta.page ?? query.page) - 1, pageSize: query.pageSize };
      const next = typeof updater === "function" ? updater(current) : updater;
      if (next.pageSize !== current.pageSize) onChange({ pageSize: next.pageSize });
      else onChange({ page: next.pageIndex + 1 });
    },
  });

  if (error && !data) {
    return (
      <div className="p-4">
        <ErrorState
          title="Requests did not load"
          message={error.message}
          onRetry={() => refetch()}
          retrying={isFetching}
        />
      </div>
    );
  }

  const filtered = query.search !== "" || query.status !== "all";

  return (
    <>
      {error && (
        <div className="p-4">
          <ErrorState
            title="This list could not be refreshed"
            message={`${error.message} You are seeing the last version that loaded.`}
            onRetry={() => refetch()}
            retrying={isFetching}
          />
        </div>
      )}
      <div
        role="region"
        aria-label="Requests table, scrollable"
        tabIndex={0}
        className="overflow-x-auto -outline-offset-2"
      >
        <table
          aria-busy={!data || isPlaceholderData}
          className={clsx(
            "w-full min-w-3xl text-left text-sm transition-opacity",
            isPlaceholderData && "opacity-60",
          )}
        >
          <caption className="sr-only">Service requests</caption>
          <thead className="border-b border-line">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const Icon = sorted ? (sorted === "asc" ? ArrowUp : ArrowDown) : ChevronsUpDown;
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined
                      }
                      className="px-4 font-medium text-muted"
                    >
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className={clsx(
                          "inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap hover:text-ink",
                          sorted && "text-ink",
                        )}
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
          <tbody className="divide-y divide-line">
            {data
              ? table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-canvas">
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-2.5 whitespace-nowrap">
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))
              : Array.from({ length: query.pageSize }, (_, index) => (
                  <tr key={index}>
                    {columns.map((_, cell) => (
                      <td key={cell} className="px-4 py-4">
                        <Skeleton className="h-4 w-24" />
                      </td>
                    ))}
                  </tr>
                ))}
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
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line px-4 py-3 text-sm">
        <p role="status" className="text-muted">
          {data
            ? `${data.meta.totalItems} ${data.meta.totalItems === 1 ? "request" : "requests"}, page ${data.meta.page} of ${data.meta.totalPages}`
            : "Loading requests…"}
        </p>
        <label className="flex items-center gap-2 text-muted">
          Rows per page
          <select
            value={query.pageSize}
            onChange={(event) => table.setPageSize(Number(event.target.value))}
            className="h-10 rounded-md border border-control bg-surface px-2 text-ink"
          >
            {[...new Set([...PAGE_SIZES, query.pageSize])].map((size) => (
              <option key={size}>{size}</option>
            ))}
          </select>
        </label>
        <div className="ml-auto flex gap-2">
          <Button
            variant="secondary"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage() || isPlaceholderData}
          >
            <ChevronLeft aria-hidden className="size-4" />
            Previous
          </Button>
          <Button
            variant="secondary"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage() || isPlaceholderData}
          >
            Next
            <ChevronRight aria-hidden className="size-4" />
          </Button>
        </div>
      </div>
    </>
  );
}
