"use client";

import { CourierMarker } from "@/components/domain/courier-marker";
import { CourierPin } from "@/components/domain/courier-pin";
import { MapControls } from "@/components/map/map-controls";
import { MapCredit } from "@/components/map/map-credit";
import { endLetter, PlacePin, type RouteEnd } from "@/components/map/place-pin";
import { StreetMap } from "@/components/map/street-map";
import { useJobRoute } from "@/hooks/use-job-route";
import { useCourierOf } from "@/hooks/use-providers";
import { activityOf } from "@/lib/activity";
import { formatCoordinates } from "@/lib/format";
import type { Place } from "@/types/geo";
import type { ServiceRequest } from "@/types/requests";

const padding = (width: number) => ({ top: 116, right: 56, bottom: width < 560 ? 208 : 128, left: 56 });

export function RouteMap({ request }: { request: ServiceRequest }) {
  const courier = useCourierOf(request.id);
  const { route, places } = useJobRoute(request, courier);
  const { pickup, destination } = request;

  return (
    <StreetMap
      className="h-[30rem] rounded-panel lg:h-auto lg:min-h-[34rem]"
      label="Map of pickup and destination"
      gestures="cooperative"
      padding={padding}
      subject={places ?? [pickup, destination]}
      route={route}
    >
      <PlacePin end="pickup" place={pickup} />
      <PlacePin end="destination" place={destination} />
      {courier && (
        <CourierMarker provider={courier}>
          <CourierPin name={courier.name} status={courier.status} />
          <span className="sr-only">
            {courier.name}, {activityOf(courier)}
          </span>
        </CourierMarker>
      )}
      <MapControls className="absolute top-4 right-4" />
      <MapCredit opens="down" className="absolute top-4 left-4" />
      <dl className="pointer-events-none absolute inset-x-4 bottom-4 grid gap-2 sm:grid-cols-2">
        <Address end="pickup" label="Pickup" place={pickup} />
        <Address end="destination" label="Destination" place={destination} />
      </dl>
    </StreetMap>
  );
}

function Address({ end, label, place }: { end: RouteEnd; label: string; place: Place }) {
  return (
    <div className="map-card">
      <dt className="flex items-center gap-2 text-sm text-soft">
        <span aria-hidden className="route-letter">
          {endLetter(end)}
        </span>
        <span>{label}</span>
      </dt>
      <dd>
        <span className="block truncate font-semibold">{place.label}</span>
        <span className="block text-sm text-soft tabular-nums">{formatCoordinates(place)}</span>
      </dd>
    </div>
  );
}
