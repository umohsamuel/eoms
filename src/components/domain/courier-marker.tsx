"use client";

import type { CSSProperties, ReactNode } from "react";
import { MapMarker } from "@/components/map/map-marker";
import { LOCATION_INTERVAL_MS } from "@/constants/live";
import { SECOND } from "@/constants/time";
import { samePoint } from "@/lib/geo";
import type { Provider } from "@/types/providers";

type Props = {
  provider: Provider;
  /** Everyone on the map, so that couriers at the same place can stand side by side. */
  crew?: Provider[];
  children: ReactNode;
};

/** Follows the streets from one reported location to the next, until the report after that. */
export function CourierMarker({ provider, crew = [], children }: Props) {
  const { id, position, trail } = provider;
  const before = crew.filter((other) => other.id < id && samePoint(other.position, position));
  return (
    <MapMarker position={position} trail={trail} glideSeconds={LOCATION_INTERVAL_MS / SECOND}>
      <div className="courier-spot" style={{ "--beside": before.length } as CSSProperties}>
        {children}
      </div>
    </MapMarker>
  );
}
