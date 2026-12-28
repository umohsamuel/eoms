"use client";

import { useState } from "react";
import { MapControls } from "@/components/map/map-controls";
import { MapCredit } from "@/components/map/map-credit";
import { PlacePin } from "@/components/map/place-pin";
import { StreetMap } from "@/components/map/street-map";
import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/error-state";
import { Words } from "@/components/ui/words";
import { SERVICE_AREA } from "@/constants/map";
import { useProviders } from "@/hooks/use-providers";
import { useRequestDetail } from "@/hooks/use-requests";
import { closeUp, snap } from "@/lib/geo";
import type { Coordinates } from "@/types/geo";
import type { Provider } from "@/types/providers";
import type { ServiceRequest } from "@/types/requests";
import { FeedCounters, PauseButton } from "./feed";
import { ProviderRowsSkeleton } from "./live-skeleton";
import { ProviderMarker } from "./provider-marker";
import { ProviderRow } from "./provider-row";

const LIST_BESIDE_MAP_FROM = 860;

export function LivePage({ initialProviderId = null }: { initialProviderId?: string | null }) {
  const [selectedId, setSelectedId] = useState(initialProviderId);
  const query = useProviders();
  const { data: providers, error } = query;
  const selected = providers?.find(({ id }) => id === selectedId);
  const { data: job } = useRequestDetail(selected?.activeRequestId ?? null);

  const select = ({ id }: Provider) => setSelectedId(id === selectedId ? null : id);

  return (
    <div className="live-layout">
      <div className="live-map">
        <StreetMap
          className="absolute inset-0"
          label="Map of provider locations"
          padding={mapPadding}
          subject={toSubject(selected, job)}
          route={job ? { from: job.pickup, to: job.destination } : null}
        >
          {providers?.map((provider) => (
            <ProviderMarker
              key={provider.id}
              provider={provider}
              selected={provider.id === selectedId}
              onSelect={() => select(provider)}
            />
          ))}
          {job && (
            <>
              <PlacePin end="pickup" place={job.pickup} />
              <PlacePin end="destination" place={job.destination} />
            </>
          )}
          <h1 className="display live-title text-3xl sm:text-5xl">
            <Words text="Live map" />
          </h1>
          <div className="absolute bottom-10 left-3 flex flex-wrap items-center gap-2 sm:left-4">
            <MapControls />
            <PauseButton />
          </div>
          <MapCredit />
        </StreetMap>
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
  // While the job is still loading, stay put instead of moving the camera twice.
  if (!selected || (selected.activeRequestId && !job)) return SERVICE_AREA;
  return job ? [snap(selected.position), job.pickup, job.destination] : closeUp(selected.position);
}

function mapPadding(width: number) {
  return width >= LIST_BESIDE_MAP_FROM
    ? { top: 104, right: 424, bottom: 108, left: 56 }
    : { top: 88, right: 32, bottom: 112, left: 32 };
}
