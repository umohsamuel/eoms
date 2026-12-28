"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { DotMap, MapMarker } from "@/components/dots/dot-map";
import { CourierPin } from "@/components/live/courier-pin";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { ProviderStatusBadge } from "@/components/ui/status";
import { Words } from "@/components/ui/words";
import { useNow } from "@/hooks/use-now";
import { useBoard, useProviders } from "@/hooks/use-operations";
import type { Provider } from "@/lib/contracts";
import { formatAge, plural } from "@/lib/format";
import { providerRecords, toLife, type ProviderRecord } from "@/lib/insights";
import { gsap, motionAllowed } from "@/lib/motion";
import { isStale, locationAge } from "@/lib/realtime/staleness";
import { RosterSkeleton } from "./providers-skeleton";

const NO_RECORD: ProviderRecord = { completed: 0, medianMinutes: 0 };
const MAX_JOB_DOTS = 24;

export function ProvidersPage() {
  const { data: providers, error, isFetching, refetch } = useProviders();
  const { data: board } = useBoard();
  const records = useMemo(() => providerRecords((board ?? []).map(toLife)), [board]);
  const porthole = useRef<HTMLDivElement>(null);
  const [pointedId, setPointedId] = useState<string | null>(null);
  const [lastPointedId, setLastPointedId] = useState<string | null>(null);
  const pointed = providers?.find(({ id }) => id === lastPointedId);

  /** Rests beside the name it belongs to and follows the pointer up and down. */
  const follow = (cell: HTMLElement, y: number) =>
    gsap.to(porthole.current, {
      x: cell.querySelector("h2 > span")!.getBoundingClientRect().right,
      y,
      duration: pointedId === null || !motionAllowed() ? 0 : 0.5,
      ease: "power3.out",
      overwrite: true,
    });

  // Only for a mouse. The live map has the same facts for everyone. Scrolling a row under a
  // resting pointer sends "over" without "move", so both are needed.
  const point = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const cell = (event.target as Element).closest<HTMLElement>("[data-provider]");
    const id = cell?.dataset.provider ?? null;
    if (cell) follow(cell, event.clientY);
    if (id === pointedId) return;
    setPointedId(id);
    if (id) setLastPointedId(id);
  };

  return (
    <div onPointerOver={point} onPointerMove={point} onPointerLeave={() => setPointedId(null)}>
      <h1 className="display pt-2 pb-8 text-[clamp(2.5rem,6vw,5.5rem)] sm:pt-4 sm:pb-10">
        <Words text="Providers" />
      </h1>
      {error && (
        <ErrorState
          title={providers ? "Providers could not be refreshed" : "Providers did not load"}
          message={error.message}
          onRetry={() => refetch()}
          retrying={isFetching}
          className="mb-4"
        />
      )}
      {!providers && !error && <RosterSkeleton />}
      {providers?.length === 0 && <EmptyState title="No providers are registered" />}
      <ul className="roster">
        {providers?.map((provider, index) => (
          <RosterRow
            key={provider.id}
            provider={provider}
            record={records.get(provider.id) ?? NO_RECORD}
            index={index}
          />
        ))}
      </ul>

      <div ref={porthole} aria-hidden className="porthole" data-open={pointedId !== null || undefined}>
        <div className="porthole-glass board">
          {pointed && (
            <DotMap
              className="absolute inset-0"
              pitch={8}
              maxScale={5}
              subject={[pointed.position]}
            >
              <MapMarker key={pointed.id} position={pointed.position} glide={2} trail>
                <CourierPin name={pointed.name} status={pointed.status} />
              </MapMarker>
            </DotMap>
          )}
        </div>
      </div>
    </div>
  );
}

function RosterRow({
  provider,
  record,
  index,
}: {
  provider: Provider;
  record: ProviderRecord;
  index: number;
}) {
  const now = useNow();
  const { id, name, vehicle, status, activeRequestId, lastLocationAt } = provider;
  const stale = isStale(lastLocationAt, now);
  return (
    <li className="roster-row rise" style={{ "--i": index } as CSSProperties}>
      <div data-provider={id} className="roster-name">
        <h2 className="display text-[clamp(1.75rem,3.4vw,3rem)]">
          <span>{name}</span>
        </h2>
        <p className="mt-1.5 text-soft">{vehicle}</p>
      </div>
      <div>
        <ProviderStatusBadge status={status} />
        <p className="mt-1 text-soft">
          {activeRequestId ? (
            <Link
              href={`/requests/${activeRequestId}`}
              prefetch={false}
              className="font-medium text-ink tabular-nums underline underline-offset-4"
            >
              {activeRequestId}
            </Link>
          ) : (
            "No job"
          )}
        </p>
      </div>
      <div>
        <p className="font-medium">
          {record.completed === 0 ? "Nothing completed yet" : `${plural(record.completed, "job")} completed`}
        </p>
        {record.completed > 0 && (
          <p className="mt-1.5 flex items-center gap-3 text-soft">
            <span
              aria-hidden
              className="job-dots"
              style={{ "--jobs": Math.min(record.completed, MAX_JOB_DOTS) } as CSSProperties}
            />
            {Math.round(record.medianMinutes)} min each
          </p>
        )}
      </div>
      <p className="text-soft min-[70rem]:text-right">
        {stale ? "Out of date, seen " : "Updated "}
        {formatAge(locationAge(lastLocationAt, now))}
      </p>
    </li>
  );
}
