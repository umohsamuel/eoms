import type { Coordinates, RouteParts } from "@/types/geo";
import type { Provider } from "@/types/providers";
import { pathLength, slicePath } from "./path";

export const isPickingUp = ({ stage }: Provider) => stage === "to_pickup" || stage === "at_pickup";

/** Cuts the way of a job where the courier is. Without one, all of it is still to come. */
export function routeParts(
  toDestination: Coordinates[],
  toPickup: Coordinates[] = [],
  courier?: Provider,
): RouteParts {
  if (!courier?.stage) return { done: [], now: [], next: toDestination };

  // The marker is still sliding along the latest stretch, so that one is not behind it yet.
  const behind = Math.max(0, courier.leg.driven - pathLength(courier.trail));
  if (isPickingUp(courier)) {
    const now = toPickup.length > 0 ? slicePath(toPickup, behind, Infinity) : [];
    return { done: [], now, next: toDestination };
  }
  return {
    done: slicePath(toDestination, 0, behind),
    now: slicePath(toDestination, behind, Infinity),
    next: [],
  };
}
