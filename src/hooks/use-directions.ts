"use client";

import { skipToken, useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/query-keys";
import { directionsService } from "@/services/directions-service";
import type { Coordinates } from "@/types/geo";

/** The way between two places along the streets. It never changes, so it loads once. */
export function useDirections(way: { from: Coordinates; to: Coordinates } | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.directions(way),
    queryFn: way ? ({ signal }) => directionsService.get(way.from, way.to, signal) : skipToken,
    staleTime: Infinity,
  });
}
