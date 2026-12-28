import type { Coordinates } from "@/types/geo";
import { metersBetween, samePoint } from "./geo";

/** Five decimals are about a meter. */
const round = (degrees: number) => Math.round(degrees * 1e5) / 1e5;

export function pathLength(path: Coordinates[]): number {
  return path
    .slice(1)
    .reduce((meters, point, index) => meters + metersBetween(path[index], point), 0);
}

/** The part of a path between two distances from its start, in meters. It has at least one point. */
export function slicePath(path: Coordinates[], from: number, to: number): Coordinates[] {
  const part = [pointAt(path, from)];
  let covered = 0;
  for (let i = 1; i < path.length; i += 1) {
    covered += metersBetween(path[i - 1], path[i]);
    if (covered > from && covered < to) part.push(path[i]);
  }
  const end = pointAt(path, to);
  return samePoint(part.at(-1)!, end) ? part : [...part, end];
}

function pointAt(path: Coordinates[], distance: number): Coordinates {
  let left = distance;
  for (let i = 1; i < path.length; i += 1) {
    const [a, b] = [path[i - 1], path[i]];
    const length = metersBetween(a, b);
    if (left < length) {
      const share = left / length;
      return {
        lat: round(a.lat + (b.lat - a.lat) * share),
        lng: round(a.lng + (b.lng - a.lng) * share),
      };
    }
    left -= length;
  }
  return path.at(-1)!;
}
