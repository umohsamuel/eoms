"use client";

import { Words } from "@/components/ui/words";
import { useListQuery } from "@/hooks/use-list-query";
import { RequestSearch } from "./request-search";
import { RequestsTable } from "./requests-table";
import { StatusFilter } from "./status-filter";

export function RequestsPage() {
  const { query, update } = useListQuery();
  return (
    <>
      <h1 className="display pt-2 pb-6 text-[clamp(2.75rem,6vw,5.5rem)] sm:pt-4 sm:pb-8">
        <Words text="Requests" />
      </h1>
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
