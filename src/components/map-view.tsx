"use client";

import "leaflet/dist/leaflet.css";
import { divIcon, latLngBounds } from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { Coordinates, ProviderStatus } from "@/lib/contracts";

export type MapMarker = {
  id: string;
  /** Full text for assistive technology and the hover tooltip. */
  label: string;
  /** One or two characters drawn on the marker. */
  short: string;
  tone: ProviderStatus | "pickup" | "destination";
  position: Coordinates;
  stale?: boolean;
  moves?: boolean;
};

type Props = {
  label: string;
  markers: MapMarker[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
};

export default function MapView({ label, markers, selectedId, onSelect }: Props) {
  const [tilesFailed, setTilesFailed] = useState(false);
  // Fit once around what is there at first; later the person controls the view.
  const [bounds] = useState(() => latLngBounds(markers.map(({ position }) => position)));

  return (
    <div role="region" aria-label={label} className="relative isolate h-full">
      <MapContainer
        bounds={bounds}
        boundsOptions={{ padding: [36, 36], maxZoom: 15 }}
        className="size-full"
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
          eventHandlers={{
            tileerror: () => setTilesFailed(true),
            tileload: () => setTilesFailed(false),
          }}
        />
        {markers.map((marker) => (
          <Pin
            key={marker.id}
            {...marker}
            selected={marker.id === selectedId}
            onSelect={onSelect}
          />
        ))}
        <FollowSelection target={markers.find(({ id }) => id === selectedId)} />
      </MapContainer>
      {tilesFailed && (
        <p className="absolute bottom-6 left-2 z-[1000] rounded bg-surface px-3 py-1.5 text-sm shadow">
          Street map unavailable. Marker positions are still correct.
        </p>
      )}
    </div>
  );
}

type PinProps = MapMarker & { selected: boolean; onSelect?: (id: string) => void };

function Pin({ id, label, short, tone, position, stale, moves, selected, onSelect }: PinProps) {
  // Rebuilding the icon replaces the marker's element, so do it only when it looks different.
  const icon = useMemo(
    () =>
      divIcon({
        className: moves ? "moves" : "",
        iconSize: [32, 32],
        html: `<span class="map-pin" data-tone="${tone}" data-stale="${Boolean(stale)}" data-selected="${selected}">${short}</span>`,
      }),
    [tone, stale, selected, short, moves],
  );
  const handlers = useMemo(() => ({ click: () => onSelect?.(id) }), [id, onSelect]);

  return (
    <Marker
      position={position}
      icon={icon}
      title={label}
      alt={label}
      keyboard={Boolean(onSelect)}
      interactive={Boolean(onSelect)}
      zIndexOffset={selected ? 1000 : 0}
      eventHandlers={handlers}
    >
      <Tooltip direction="top" offset={[0, -16]}>
        {label}
      </Tooltip>
    </Marker>
  );
}

/** Brings a newly selected marker into view, then leaves the map alone. */
function FollowSelection({ target }: { target?: MapMarker }) {
  const map = useMap();
  const id = target?.id;
  useEffect(() => {
    if (target) map.panTo(target.position);
    // Only a new selection should move the map, not every location update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, id]);
  return null;
}
