"use client";

import clsx from "clsx";
import type { CSSProperties, MouseEvent } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/error-state";
import { useRequestList } from "@/hooks/use-requests";
import type { RequestListQuery } from "@/types/requests";
import { Pagination } from "./pagination";
import { SkeletonRows } from "./requests-skeleton";
import { SortMenu } from "./sort-menu";
import { SortableHeader } from "./sortable-header";
import { useRequestsTable } from "./use-requests-table";
import { useRowHighlight } from "./use-row-highlight";

type Props = {
  query: RequestListQuery;
  onChange: (changes: Partial<RequestListQuery>) => void;
};

export function RequestsTable({ query, onChange }: Props) {
  const requests = useRequestList(query);
  const { data, error, isPlaceholderData } = requests;
  const table = useRequestsTable(data, query, onChange);
  const { highlight, handlers } = useRowHighlight();

  if (error && !data) return <QueryError query={requests} subject="Requests" className="mt-4" />;

  return (
    <section aria-label="Request list" className="panel mt-4 p-1 sm:p-3">
      <QueryError query={requests} subject="This list" className="mb-3" />
      <SortMenu sort={query.sort} order={query.order} onChange={onChange} />
      <div className="relative">
        <div ref={highlight} aria-hidden className="row-highlight" />
        {/* Explicit roles: rows become stacked blocks on phones, which would drop the built-in ones. */}
        <table
          role="table"
          aria-label="Service requests"
          aria-busy={!data || isPlaceholderData}
          className={clsx("requests-table", isPlaceholderData && "opacity-55")}
          {...handlers}
        >
          <thead role="rowgroup">
            {table.getHeaderGroups().map((group) => (
              <tr role="row" key={group.id}>
                {group.headers.map((header) => (
                  <SortableHeader
                    key={header.id}
                    column={header.column.id}
                    sorted={header.column.getIsSorted()}
                    onSort={header.column.getToggleSortingHandler()}
                  >
                    <table.FlexRender header={header} />
                  </SortableHeader>
                ))}
              </tr>
            ))}
          </thead>
          <tbody role="rowgroup">
            {!data && <SkeletonRows count={query.pageSize} />}
            {table.getRowModel().rows.map((row, index) => (
              <tr
                key={row.id}
                role="row"
                data-row
                className="row-in"
                style={{ "--i": index } as CSSProperties}
                onClick={openRow}
              >
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} role="cell" data-column={cell.column.id}>
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data?.data.length === 0 && (
        <NoRequests
          filtered={query.search !== "" || query.status !== "all"}
          onClear={() => onChange({ search: "", status: "all" })}
        />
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

/** The whole row opens the request, but the link inside stays the only stop for the keyboard. */
function openRow({ target, currentTarget }: MouseEvent<HTMLElement>): void {
  if (target instanceof Element && target.closest("a")) return;
  currentTarget.querySelector("a")?.click();
}

function NoRequests({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <EmptyState title={filtered ? "No requests match these filters" : "No requests yet"}>
      {filtered && (
        <Button variant="secondary" onClick={onClear}>
          Clear filters
        </Button>
      )}
    </EmptyState>
  );
}
