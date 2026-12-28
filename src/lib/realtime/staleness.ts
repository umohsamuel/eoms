/** Providers report every 2 s, so 15 s without a location means something is wrong. */
export const STALE_AFTER_MS = 15_000;

export function locationAge(lastLocationAt: string, now: number): number {
  return Math.max(0, now - Date.parse(lastLocationAt));
}

export function isStale(lastLocationAt: string, now: number): boolean {
  return locationAge(lastLocationAt, now) > STALE_AFTER_MS;
}
