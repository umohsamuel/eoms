"use client";

import { useState } from "react";
import { DotMap, MapCredit, MapMarker } from "@/components/dots/dot-map";
import { CourierPin } from "@/components/live/courier-pin";
import { MapControls } from "@/components/live/map-controls";
import { useProviders } from "@/hooks/use-operations";
import type { Place, ServiceRequest } from "@/lib/contracts";
import { formatCoordinates } from "@/lib/format";
import type { MapScene } from "@/lib/map/scene";

/** The address cards sit side by side when there is room, and stack when there is not. */
const insets = (width: number) => ({ top: 84, right: 48, bottom: width < 560 ? 216 : 128, left: 48 });

/** Pickup, destination and, while the job is under way, the courier between them. */
export function RouteMap({ request }: { request: ServiceRequest }) {
  const [scene, setScene] = useState<MapScene | null>(null);
  const { data: providers } = useProviders();
  const courier = providers?.find((provider) => provider.activeRequestId === request.id);
  const { pickup, destination, status } = request;

  return (
    <div className="board relative h-[30rem] overflow-hidden rounded-panel lg:h-auto lg:min-h-[34rem]">
      <DotMap
        className="absolute inset-0"
        labels
        interactive={{ label: "Map of pickup and destination", cooperative: true }}
        insets={insets}
        maxScale={18}
        subject={[pickup, destination]}
        route={{ from: pickup, to: destination, flows: status === "accepted" }}
        onScene={setScene}
      >
        <MapMarker position={pickup}>
          <span className="place-pin" title={`Pickup: ${pickup.label}`}>
            <span className="sr-only">Pickup: {pickup.label}</span>
            <span aria-hidden>P</span>
          </span>
        </MapMarker>
        <MapMarker position={destination}>
          <span className="place-pin" data-end title={`Destination: ${destination.label}`}>
            <span className="sr-only">Destination: {destination.label}</span>
            <span aria-hidden>D</span>
          </span>
        </MapMarker>
        {courier && (
          <MapMarker position={courier.position} glide={2} trail>
            <CourierPin name={courier.name} status={courier.status} />
            <span className="sr-only">{courier.name} is here</span>
          </MapMarker>
        )}
      </DotMap>
      <MapCredit className="absolute top-7 left-6" />
      <MapControls scene={scene} className="absolute top-4 right-4" />
      <dl className="pointer-events-none absolute inset-x-3 bottom-3 grid gap-2 sm:grid-cols-2">
        <Address label="Pickup" place={pickup} />
        <Address label="Destination" place={destination} />
      </dl>
    </div>
  );
}

function Address({ label, place }: { label: string; place: Place }) {
  return (
    <div className="pointer-events-auto rounded-[1.125rem] bg-well px-5 py-3">
      <dt className="text-sm text-soft">{label}</dt>
      <dd>
        <span className="block truncate font-semibold">{place.label}</span>
        <span className="block text-sm text-soft tabular-nums">{formatCoordinates(place)}</span>
      </dd>
    </div>
  );
}
