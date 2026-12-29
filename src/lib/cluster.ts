import type { Coordinates } from "@/types/geo";

/** The width of the whole world on the map at zoom 0. */
const WORLD_PIXELS = 512;

/** Where a place is on the map at a zoom, in pixels (Web Mercator). */
function toPixels({ lat, lng }: Coordinates, zoom: number) {
  const size = WORLD_PIXELS * 2 ** zoom;
  const latitude = Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  return { x: (size * lng) / 360, y: (size * latitude) / (2 * Math.PI) };
}

/** Puts items whose markers would overlap in one group. Each group starts with its first item. */
export function groupOverlapping<T extends { position: Coordinates }>(
  items: T[],
  zoom: number,
  pixels: number,
): T[][] {
  const groups: { x: number; y: number; members: T[] }[] = [];
  for (const item of items) {
    const { x, y } = toPixels(item.position, zoom);
    const near = groups.find((group) => Math.hypot(group.x - x, group.y - y) < pixels);
    if (near) near.members.push(item);
    else groups.push({ x, y, members: [item] });
  }
  return groups.map(({ members }) => members);
}
