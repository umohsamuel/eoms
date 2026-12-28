import type { Coordinates } from "@/types/geo";

/** OpenFreeMap serves OpenStreetMap data without a key, a bill or a request limit. */
export const TILE_HOST = "https://tiles.openfreemap.org";

export const MAP_STYLES = {
  light: `${TILE_HOST}/styles/bright`,
  dark: `${TILE_HOST}/styles/dark`,
};

/** Says where the tiles are. Both styles read it. */
export const TILE_INDEX = `${TILE_HOST}/planet`;

export const MAP_ZOOM = { min: 8, max: 18, closest: 15 };

/** Opposite corners of the part of London that the couriers work in. */
export const SERVICE_AREA: Coordinates[] = [
  { lat: 51.549, lng: -0.199 },
  { lat: 51.4605, lng: -0.006 },
];
