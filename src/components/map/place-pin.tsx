import type { Place } from "@/types/geo";
import { MapMarker } from "./map-marker";

const ENDS = {
  pickup: { letter: "A", label: "Pickup" },
  destination: { letter: "B", label: "Destination" },
};

export type RouteEnd = keyof typeof ENDS;

export const endLetter = (end: RouteEnd) => ENDS[end].letter;

/** The usual drop-shaped pin, with its tip on the place. */
export function PlacePin({ end, place }: { end: RouteEnd; place: Place }) {
  const { letter, label } = ENDS[end];
  return (
    <MapMarker position={place} anchor="bottom">
      <span className="place-pin" title={`${label}: ${place.label}`}>
        <svg viewBox="0 0 32 40" aria-hidden>
          <path d="M16 39C10.500 31.500 2 25.500 2 16a14 14 0 0 1 28 0c0 9.500-8.500 15.500-14 23Z" />
        </svg>
        <span aria-hidden>{letter}</span>
        <span className="sr-only">
          {label}: {place.label}
        </span>
      </span>
    </MapMarker>
  );
}
