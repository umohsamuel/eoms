"use client";

import type { ReactNode } from "react";
import { MapMarker } from "@/components/map/map-marker";
import { LOCATION_INTERVAL_MS } from "@/constants/live";
import { SECOND } from "@/constants/time";
import type { Provider } from "@/types/providers";

type Props = { provider: Provider; children: ReactNode };

/** Slides from one reported location to the next, for as long as the next report takes. */
export function CourierMarker({ provider, children }: Props) {
  return (
    <MapMarker position={provider.position} glideSeconds={LOCATION_INTERVAL_MS / SECOND}>
      {children}
    </MapMarker>
  );
}
