"use client";

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { CourierPin } from "@/components/domain/courier-pin";
import { DotMap, MapMarker } from "@/components/brand/dot-map";
import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/error-state";
import { PageHeading } from "@/components/ui/page-heading";
import { useProviders } from "@/hooks/use-providers";
import { useBoard } from "@/hooks/use-requests";
import { providerRecords, toLife, type ProviderRecord } from "@/lib/insights";
import { gsap, motionAllowed } from "@/lib/motion";
import { RosterSkeleton } from "./providers-skeleton";
import { RosterRow } from "./roster-row";

const NO_RECORD: ProviderRecord = { completed: 0, medianMinutes: 0 };

export function ProvidersPage() {
  const query = useProviders();
  const { data: providers, error } = query;
  const { data: board } = useBoard();
  const records = useMemo(() => providerRecords((board ?? []).map(toLife)), [board]);
  const porthole = useRef<HTMLDivElement>(null);
  const [pointedId, setPointedId] = useState<string | null>(null);
  const [lastPointedId, setLastPointedId] = useState<string | null>(null);
  const pointed = providers?.find(({ id }) => id === lastPointedId);

  const follow = (cell: HTMLElement, y: number) =>
    gsap.to(porthole.current, {
      x: cell.querySelector("h2 > span")!.getBoundingClientRect().right,
      y,
      duration: pointedId === null || !motionAllowed() ? 0 : 0.5,
      ease: "power3.out",
      overwrite: true,
    });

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
      <PageHeading>Providers</PageHeading>
      <QueryError query={query} subject="Providers" className="mb-4" />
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
