import { LOCATION_STALE_AFTER_MS } from "@/constants/live";

export function locationAge(lastLocationAt: string, now: number): number {
  return Math.max(0, now - Date.parse(lastLocationAt));
}

export function isStale(lastLocationAt: string, now: number): boolean {
  return locationAge(lastLocationAt, now) > LOCATION_STALE_AFTER_MS;
}
