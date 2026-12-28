import type { Coordinates } from "@/types/geo";

const EARTH_RADIUS_KM = 6371;
const CLOSE_UP = { lat: 0.012, lng: 0.02 };

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** In a straight line. */
export function distanceKm(a: Coordinates, b: Coordinates): number {
  const x = radians(b.lng - a.lng) * Math.cos(radians((a.lat + b.lat) / 2));
  const y = radians(b.lat - a.lat);
  return Math.hypot(x, y) * EARTH_RADIUS_KM;
}

/** The nearest point of a grid of about a kilometre, so that a camera does not follow every step. */
export function snap({ lat, lng }: Coordinates): Coordinates {
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 60) / 60 };
}

/** Opposite corners of the few streets around a place. */
export function closeUp(place: Coordinates): Coordinates[] {
  const { lat, lng } = snap(place);
  return [
    { lat: lat - CLOSE_UP.lat, lng: lng - CLOSE_UP.lng },
    { lat: lat + CLOSE_UP.lat, lng: lng + CLOSE_UP.lng },
  ];
}
