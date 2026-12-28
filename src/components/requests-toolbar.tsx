"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { REQUEST_STATUSES, type RequestListQuery } from "@/lib/contracts";
import { REQUEST_STATUS_APPEARANCE } from "@/components/ui/status-badge";

const SEARCH_DELAY_MS = 300;

type Props = {
  query: RequestListQuery;
  onChange: (changes: Partial<RequestListQuery>) => void;
};

export function RequestsToolbar({ query, onChange }: Props) {
  const [text, setText] = useState(query.search);
  const [appliedSearch, setAppliedSearch] = useState(query.search);

  // The URL can change without typing (a link, or "Clear filters"); follow it when it does.
  if (query.search !== appliedSearch) {
    setAppliedSearch(query.search);
    if (query.search !== text.trim()) setText(query.search);
  }

  useEffect(() => {
    const search = text.trim();
    if (search === query.search) return;
    const timer = setTimeout(() => onChange({ search }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, query.search, onChange]);

  return (
    <div className="flex flex-wrap items-end gap-4 border-b border-line p-4">
      <label className="min-w-56 flex-1 text-sm font-medium">
        Search
        <span className="relative mt-1.5 block">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={text}
            maxLength={100}
            onChange={(event) => setText(event.target.value)}
            placeholder="Request ID, customer or provider"
            className="h-10 w-full rounded-md border border-control bg-surface pr-3 pl-9 font-normal placeholder:text-muted"
          />
        </span>
      </label>
      <label className="text-sm font-medium">
        Status
        <select
          value={query.status}
          onChange={(event) =>
            onChange({ status: event.target.value as RequestListQuery["status"] })
          }
          className="mt-1.5 block h-10 rounded-md border border-control bg-surface px-3 font-normal"
        >
          <option value="all">All statuses</option>
          {REQUEST_STATUSES.map((status) => (
            <option key={status} value={status}>
              {REQUEST_STATUS_APPEARANCE[status].label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
