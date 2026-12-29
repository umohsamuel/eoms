"use client";

import { useSyncExternalStore } from "react";
import type { MapEngine } from "./map-engine";

const STEPS = 4;
const never = () => () => {};

/** The zoom in quarter steps, so that a zoom gesture does not render on every frame. */
export function useMapZoom(map: MapEngine | null): number | null {
  return useSyncExternalStore(
    map?.onZoom ?? never,
    () => (map ? Math.round(map.zoom() * STEPS) / STEPS : null),
    () => null,
  );
}
