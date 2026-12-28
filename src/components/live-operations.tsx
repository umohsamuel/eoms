"use client";

import clsx from "clsx";
import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LazyMap } from "@/components/map";
import { useConnection } from "@/components/realtime-provider";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { ProviderStatusBadge } from "@/components/ui/status-badge";
import { useNow } from "@/hooks/use-now";
import { useProviders } from "@/hooks/use-operations";
import type { Provider } from "@/lib/contracts";
import { formatAge, formatCoordinates } from "@/lib/format";
import { isStale, locationAge } from "@/lib/realtime/staleness";

export function LiveOperations() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data: providers, error, isFetching, refetch } = useProviders();
  const { status, applied, duplicates, outdated, clockOffsetMs, pause, resume } = useConnection();
  const now = useNow() + clockOffsetMs;
  const paused = status === "paused";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Live operations</h1>
        <Button variant="secondary" onClick={paused ? resume : pause}>
          {paused ? "Resume updates" : "Pause updates"}
        </Button>
      </div>

      {error && (
        <div className="mt-5">
          <ErrorState
            title={providers ? "Providers could not be refreshed" : "Providers did not load"}
            message={error.message}
            onRetry={() => refetch()}
            retrying={isFetching}
          />
        </div>
      )}

      {!providers && !error && (
        <div role="status" className="mt-5 grid gap-6 lg:grid-cols-[1fr_22rem]">
          <span className="sr-only">Loading providers…</span>
          <Skeleton className="h-96 lg:h-[36rem]" />
          <Skeleton className="h-96 lg:h-[36rem]" />
        </div>
      )}

      {providers?.length === 0 && <EmptyState title="No providers are registered" />}

      {providers && providers.length > 0 && (
        <div className="mt-5 grid overflow-hidden rounded-lg border border-line bg-surface lg:h-[36rem] lg:grid-cols-[1fr_22rem]">
          <div className="h-80 sm:h-96 lg:h-full">
            <LazyMap
              label="Map of provider locations"
              selectedId={selectedId}
              onSelect={setSelectedId}
              markers={providers.map((provider) => toMarker(provider, now))}
            />
          </div>
          <ul
            aria-label="Providers"
            className="divide-y divide-line border-line max-lg:border-t lg:overflow-y-auto lg:border-l"
          >
            {providers.map((provider) => (
              <ProviderRow
                key={provider.id}
                provider={provider}
                now={now}
                selected={provider.id === selectedId}
                onSelect={() => setSelectedId(provider.id)}
              />
            ))}
          </ul>
        </div>
      )}

      <p className="mt-3 text-sm text-muted tabular-nums" data-testid="feed-counters">
        {applied} updates applied since this page opened. Ignored {duplicates} duplicate and{" "}
        {outdated} out-of-date.
      </p>
    </>
  );
}

function toMarker(provider: Provider, now: number) {
  const stale = isStale(provider.lastLocationAt, now);
  return {
    id: provider.id,
    short: provider.id.slice(-2),
    tone: provider.status,
    stale: stale && provider.status !== "offline",
    moves: true,
    position: provider.position,
    label: `${provider.name}, ${provider.status}${stale ? ", location out of date" : ""}`,
  };
}

type RowProps = { provider: Provider; now: number; selected: boolean; onSelect: () => void };

function ProviderRow({ provider, now, selected, onSelect }: RowProps) {
  const stale = isStale(provider.lastLocationAt, now);
  return (
    <li
      data-testid={`provider-${provider.id}`}
      className={clsx("relative px-4 py-3 text-sm", selected && "bg-brand-soft")}
    >
      <div className="flex items-center justify-between gap-3">
        {/* The button's ::after covers the row, so the whole row is clickable. */}
        <button
          type="button"
          aria-pressed={selected}
          onClick={onSelect}
          className="text-left font-medium after:absolute after:inset-0"
        >
          <span className="mr-2 font-mono text-muted">{provider.id.slice(-2)}</span>
          {provider.name}
        </button>
        <ProviderStatusBadge status={provider.status} />
      </div>
      <p className="mt-1 font-mono text-xs text-muted">{formatCoordinates(provider.position)}</p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-xs">
        <p className={clsx("flex items-center gap-1", stale ? "font-medium text-pending" : "text-muted")}>
          {stale && <TriangleAlert aria-hidden className="size-3.5" />}
          {stale ? "Stale location, updated " : "Updated "}
          {formatAge(locationAge(provider.lastLocationAt, now))}
        </p>
        {provider.activeRequestId && (
          <Link
            href={`/requests/${provider.activeRequestId}`}
            prefetch={false}
            className="relative z-10 font-mono text-brand underline underline-offset-2"
          >
            {provider.activeRequestId}
          </Link>
        )}
      </div>
    </li>
  );
}
