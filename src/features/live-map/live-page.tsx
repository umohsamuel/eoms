"use client";

import { useState } from "react";
import { DotMap, MapCredit, MapMarker } from "@/components/brand/dot-map";
import { MapControls } from "@/components/map/map-controls";
import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/error-state";
import { Words } from "@/components/ui/words";
import { useProviders } from "@/hooks/use-providers";
import { useRequestDetail } from "@/hooks/use-requests";
import { SERVICE_AREA } from "@/lib/map/labels";
import type { MapScene } from "@/lib/map/scene";
import type { Coordinates } from "@/types/geo";
import type { Provider } from "@/types/providers";
import type { ServiceRequest } from "@/types/requests";
import { FeedCounters, PauseButton } from "./feed";
import { ProviderRowsSkeleton } from "./live-skeleton";
import { ProviderMarker } from "./provider-marker";
import { ProviderRow } from "./provider-row";

const LIST_BESIDE_MAP_FROM = 860;
const CLOSE_UP = { lat: 0.012, lng: 0.02 };

export function LivePage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scene, setScene] = useState<MapScene | null>(null);
  const query = useProviders();
  const { data: providers, error } = query;
  const selected = providers?.find(({ id }) => id === selectedId);
  const { data: job } = useRequestDetail(selected?.activeRequestId ?? null);

  const select = ({ id }: Provider) => setSelectedId(id === selectedId ? null : id);

  return (
    <div className="live-layout">
      <div className="live-map board">
        <DotMap
          className="absolute inset-0"
          labels
          interactive={{ label: "Map of provider locations", cooperative: false }}
          insets={mapInsets}
          subject={toSubject(selected, job)}
          route={job ? { from: job.pickup, to: job.destination, flows: true } : null}
          onScene={setScene}
        >
          {providers?.map((provider) => (
            <ProviderMarker
              key={provider.id}
              provider={provider}
              selected={provider.id === selectedId}
              onSelect={() => select(provider)}
            />
          ))}
          {job && <JobEnds job={job} />}
        </DotMap>
        <h1 className="display corner-label pointer-events-none top-0 left-0 rounded-br-panel text-4xl sm:text-6xl">
          <Words text="Live map" />
        </h1>
        <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-2 sm:bottom-5 sm:left-5">
          <MapControls scene={scene} />
          <PauseButton />
        </div>
        <MapCredit className="absolute top-4 right-5 lg:top-auto lg:right-[26rem] lg:bottom-9" />
      </div>

      <div className="live-list panel">
        <QueryError query={query} subject="Providers" className="m-2.5" />
        {providers?.length === 0 && <EmptyState title="No providers are registered" />}
        {providers && providers.length > 0 && (
          <ul aria-label="Providers" className="p-2.5">
            {providers.map((provider, index) => (
              <ProviderRow
                key={provider.id}
                index={index}
                provider={provider}
                job={provider.id === selectedId ? job : undefined}
                selected={provider.id === selectedId}
                onSelect={() => select(provider)}
              />
            ))}
          </ul>
        )}
        {!providers && !error && <ProviderRowsSkeleton />}
        <FeedCounters />
      </div>
    </div>
  );
}

function toSubject(selected: Provider | undefined, job: ServiceRequest | undefined): Coordinates[] {
  if (!selected || (selected.activeRequestId && !job)) return SERVICE_AREA;
  const lat = Math.round(selected.position.lat * 100) / 100;
  const lng = Math.round(selected.position.lng * 60) / 60;
  if (job) return [{ lat, lng }, job.pickup, job.destination];
  return [
    { lat: lat - CLOSE_UP.lat, lng: lng - CLOSE_UP.lng },
    { lat: lat + CLOSE_UP.lat, lng: lng + CLOSE_UP.lng },
  ];
}

function mapInsets(width: number) {
  const beside = width >= LIST_BESIDE_MAP_FROM;
  return beside
    ? { top: 96, right: 420, bottom: 84, left: 48 }
    : { top: 84, right: 28, bottom: 84, left: 28 };
}

function JobEnds({ job }: { job: ServiceRequest }) {
  return (
    <>
      <MapMarker position={job.pickup}>
        <span className="route-end">
          <span className="sr-only">Pickup: {job.pickup.label}</span>
        </span>
      </MapMarker>
      <MapMarker position={job.destination}>
        <span className="route-end" data-end>
          <span className="sr-only">Destination: {job.destination.label}</span>
        </span>
      </MapMarker>
    </>
  );
}
