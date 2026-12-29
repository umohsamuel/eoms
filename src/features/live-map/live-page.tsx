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
import { useJobRoute } from "@/hooks/use-job-route";
import { useProviders } from "@/hooks/use-providers";
import { useRequestDetail } from "@/hooks/use-requests";
import { closeUp } from "@/lib/geo";
import type { Coordinates } from "@/types/geo";
import type { Provider } from "@/types/providers";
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
  const { route, places } = useJobRoute(job, selected);

  const select = ({ id }: Provider) => setSelectedId(id === selectedId ? null : id);

  return (
    <div className="live-layout">
      <div className="live-map">
        <StreetMap
          className="absolute inset-0"
          label="Map of provider locations"
          padding={mapPadding}
          subject={toSubject(selected, places)}
          route={route}
        >
          {providers?.map((provider) => (
            <ProviderMarker
              key={provider.id}
              provider={provider}
              crew={providers}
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
          <h1 className="display live-title text-page">
            <Words text="Live map" />
          </h1>
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-end gap-2 *:pointer-events-auto max-sm:justify-between">
            <MapControls className="max-sm:order-last max-sm:flex-col" />
            <div className="relative flex gap-2">
              <PauseButton />
              <MapCredit opens="up" />
            </div>
          </div>
        </StreetMap>
      </div>

      <div className="live-list panel">
        <QueryError query={query} subject="Providers" className="m-3" />
        {providers?.length === 0 && <EmptyState title="No providers are registered" />}
        {providers && providers.length > 0 && (
          <ul aria-label="Providers" className="p-3">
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

/** `null` while a job is still loading, so that the camera moves once instead of twice. */
function toSubject(selected: Provider | undefined, jobPlaces: Coordinates[] | null) {
  if (!selected) return SERVICE_AREA;
  return selected.activeRequestId ? jobPlaces : closeUp(selected.position);
}

function mapPadding(width: number) {
  return width >= LIST_BESIDE_MAP_FROM
    ? { top: 104, right: 424, bottom: 92, left: 56 }
    : { top: 88, right: 88, bottom: 92, left: 32 };
}
