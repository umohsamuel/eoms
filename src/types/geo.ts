import type * as z from "zod/mini";
import type { coordinatesSchema, placeSchema } from "@/schemas/coordinates";

export type Coordinates = z.infer<typeof coordinatesSchema>;

export type Place = z.infer<typeof placeSchema>;

/** The way from one place to another along the streets. */
export type Directions = { meters: number; path: Coordinates[] };

/** A job's route on a map, in the parts that look different. */
export type RouteParts = {
  done: Coordinates[];
  /** From the courier to the next stop. */
  now: Coordinates[];
  /** From the pickup to the destination, while the courier is still on the way to the pickup. */
  next: Coordinates[];
};
