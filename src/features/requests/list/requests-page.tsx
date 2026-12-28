"use client";

import { PageHeading } from "@/components/ui/page-heading";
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
          <RequestSearch value={query.search} onChange={(search) => update({ search })} />
        </div>
      </div>
      <RequestsTable query={query} onChange={update} />
    </>
  );
}
