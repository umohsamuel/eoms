"use client";

import { PageHeading } from "@/components/ui/page-heading";
import { ExportButton } from "./export-button";
import { RequestSearch } from "./request-search";
import { RequestsTable } from "./requests-table";
import { StatusFilter } from "./status-filter";
import { useListQuery } from "./use-list-query";

export function RequestsPage() {
  const { query, update } = useListQuery();
  return (
    <>
      <PageHeading>Requests</PageHeading>
      <div className="@container">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <StatusFilter value={query.status} onChange={(status) => update({ status })} />
          <div className="flex flex-1 justify-end gap-2">
            <RequestSearch value={query.search} onChange={(search) => update({ search })} />
            <ExportButton query={query} />
          </div>
        </div>
      </div>
      <RequestsTable query={query} onChange={update} />
    </>
  );
}
