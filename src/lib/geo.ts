import type { Coordinates } from "@/types/geo";

const EARTH_RADIUS_METERS = 6_371_000;
const CLOSE_UP = { lat: 0.012, lng: 0.02 };

const radians = (degrees: number) => (degrees * Math.PI) / 180;

export const samePoint = (a: Coordinates, b: Coordinates) => a.lat === b.lat && a.lng === b.lng;

/** In a straight line. */
export function metersBetween(a: Coordinates, b: Coordinates): number {
  const x = radians(b.lng - a.lng) * Math.cos(radians((a.lat + b.lat) / 2));
  const y = radians(b.lat - a.lat);
  return Math.hypot(x, y) * EARTH_RADIUS_METERS;
}

/** Opposite corners of the few streets around a place. */
export function closeUp({ lat, lng }: Coordinates): Coordinates[] {
  // On a grid of about a kilometre, so that a camera does not follow every step.
  const center = { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 60) / 60 };
  return [
    { lat: center.lat - CLOSE_UP.lat, lng: center.lng - CLOSE_UP.lng },
    { lat: center.lat + CLOSE_UP.lat, lng: center.lng + CLOSE_UP.lng },
  ];
}
