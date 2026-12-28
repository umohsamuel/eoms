"use client";

import { functionalUpdate, useTable, type SortingState } from "@tanstack/react-table";
import type { Page } from "@/types/api";
import type { RequestListQuery, RequestSortField, ServiceRequest } from "@/types/requests";
import { columns, features } from "./request-columns";

const NO_ROWS: ServiceRequest[] = [];

/** The API sorts and pages. The table only reports what was asked for, as changes to the query. */
export function useRequestsTable(
  page: Page<ServiceRequest> | undefined,
  query: RequestListQuery,
  onChange: (changes: Partial<RequestListQuery>) => void,
) {
  const sorting: SortingState = [{ id: query.sort, desc: query.order === "desc" }];
  const pagination = {
    pageIndex: (page?.meta.page ?? query.page) - 1,
    pageSize: query.pageSize,
  };

  return useTable({
    features,
    columns,
    data: page?.data ?? NO_ROWS,
    getRowId: (request) => request.id,
    manualSorting: true,
    manualPagination: true,
    enableSortingRemoval: false,
    rowCount: page?.meta.totalItems ?? 0,
    state: { sorting, pagination },
    onSortingChange: (updater) => {
      const [next] = functionalUpdate(updater, sorting);
      if (next) onChange({ sort: next.id as RequestSortField, order: next.desc ? "desc" : "asc" });
    },
    onPaginationChange: (updater) => {
      const next = functionalUpdate(updater, pagination);
      if (next.pageSize !== pagination.pageSize) onChange({ pageSize: next.pageSize });
      else onChange({ page: next.pageIndex + 1 });
    },
  });
}
