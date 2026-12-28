import { samePoint } from "@/lib/geo";
import { pathLength, slicePath } from "@/lib/path";
import type { Coordinates } from "@/types/geo";
import type { Leg, Provider } from "@/types/providers";
import { PLACES } from "./places";
import lines from "./street-routes.json";

/** Place -> place -> the way there. `scripts/build-street-routes.mjs` makes the file. */
const LINES: Record<string, Record<string, string | undefined> | undefined> = lines;

const labelOf = (point: Coordinates) => PLACES.find((place) => samePoint(place, point))?.label ?? "";

export function findStreetRoute(from: Coordinates, to: Coordinates): Coordinates[] | undefined {
  if (samePoint(from, to)) return [{ lat: to.lat, lng: to.lng }];
  const line = LINES[labelOf(from)]?.[labelOf(to)];
  return line === undefined ? undefined : decode(line);
}

/** Along the streets, or straight ahead between places that have no route. */
export function streetRoute(from: Coordinates, to: Coordinates): Coordinates[] {
  return findStreetRoute(from, to) ?? [from, to].map(({ lat, lng }) => ({ lat, lng }));
}

type Progress = Pick<Provider, "position" | "trail" | "leg"> & { arrived: boolean };

export function driveOn(leg: Leg, meters: number): Progress {
  const path = streetRoute(leg.from, leg.to);
  const length = Math.ceil(pathLength(path));
  const driven = Math.min(Math.round(leg.driven + meters), length);
  const trail = slicePath(path, leg.driven, driven);
  return { position: trail.at(-1)!, trail, leg: { ...leg, driven }, arrived: driven === length };
}

/** Reads the encoded polyline format of Google Maps. */
function decode(line: string): Coordinates[] {
  const path: Coordinates[] = [];
  let at = 0;
  const next = () => {
    let value = 0;
    for (let shift = 0; ; shift += 5) {
      const bits = line.charCodeAt(at++) - 63;
      value |= (bits & 31) << shift;
      if (bits < 32) return value & 1 ? ~(value >> 1) : value >> 1;
    }
  };
  let [lat, lng] = [0, 0];
  while (at < line.length) {
    lat += next();
    lng += next();
    path.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return path;
}
