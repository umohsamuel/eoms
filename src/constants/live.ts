import { SECOND } from "./time";

/** How often a courier's tracker reports where it is. */
export const LOCATION_INTERVAL_MS = 2 * SECOND;

/** A location older than this is shown as out of date. */
export const LOCATION_STALE_AFTER_MS = 15 * SECOND;

/** The server proves that the live stream is alive this often, even when nothing changes. */
export const HEARTBEAT_MS = 5 * SECOND;

/** Three missed heartbeats mean that the connection is dead. */
export const SILENCE_LIMIT_MS = 3 * HEARTBEAT_MS;
