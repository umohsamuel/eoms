"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import type { RequestListQuery } from "@/lib/contracts";
import { DEFAULT_LIST_QUERY, parseListQuery } from "@/lib/list-query";

/** Table state lives in the URL, so a filtered view can be reloaded, shared and returned to. */
export function useListQuery() {
  const searchParams = useSearchParams();
  const query = useMemo(() => parseListQuery(new URLSearchParams(searchParams)), [searchParams]);

  const update = useCallback((changes: Partial<RequestListQuery>) => {
    // Read the address bar, not a render's copy: a delayed search must not undo a newer filter.
    const current = parseListQuery(new URLSearchParams(window.location.search));
    // Any change other than paging starts again from the first page.
    const next = { ...current, page: 1, ...changes };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (value !== DEFAULT_LIST_QUERY[key as keyof RequestListQuery]) params.set(key, String(value));
    }
    const search = params.toString();
    // Next.js keeps useSearchParams in step with this, without a server round trip.
    window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
  }, []);

  return { query, update };
}
