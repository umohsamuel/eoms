"use client";

import { RequestsTable } from "@/components/requests-table";
import { RequestsToolbar } from "@/components/requests-toolbar";
import { SummaryStrip } from "@/components/summary-strip";
import { useListQuery } from "@/hooks/use-list-query";

export function RequestsDashboard() {
  const { query, update } = useListQuery();
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Requests</h1>
      <SummaryStrip selected={query.status} onSelect={(status) => update({ status })} />
      <section aria-label="Request list" className="mt-6 rounded-lg border border-line bg-surface">
        <RequestsToolbar query={query} onChange={update} />
        <RequestsTable query={query} onChange={update} />
      </section>
    </>
  );
}
