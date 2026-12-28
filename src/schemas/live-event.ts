import * as z from "zod/mini";
import { JOB_STAGES, PROVIDER_STATUSES } from "@/constants/providers";
import { REQUEST_STATUSES } from "@/constants/requests";
import { coordinatesSchema, placeSchema } from "./coordinates";

const providerRefSchema = z.object({ id: z.string(), name: z.string() });

export const legSchema = z.object({
  from: placeSchema,
  to: placeSchema,
  /** How many meters of it the courier has covered. */
  driven: z.number().check(z.nonnegative()),
});

/**
 * `changes` always carries the entity's complete set of mutable fields, so applying
 * only the newest event is enough even if some were missed.
 */
const eventBase = {
  eventId: z.string().check(z.minLength(1)),
  sequence: z.int().check(z.nonnegative()),
  occurredAt: z.iso.datetime(),
  entityId: z.string().check(z.minLength(1)),
};

const requestEventSchema = z.object({
  ...eventBase,
  type: z.enum(["request.created", "request.updated"]),
  changes: z.object({
    status: z.enum(REQUEST_STATUSES),
    provider: z.nullable(providerRefSchema),
    acceptedAt: z.nullable(z.iso.datetime()),
    closedAt: z.nullable(z.iso.datetime()),
    cancelledBy: z.nullable(z.string()),
    updatedAt: z.iso.datetime(),
  }),
});

const providerEventSchema = z.object({
  ...eventBase,
  type: z.literal("provider.updated"),
  changes: z.object({
    status: z.enum(PROVIDER_STATUSES),
    position: coordinatesSchema,
    trail: z.array(coordinatesSchema).check(z.minLength(1)),
    leg: legSchema,
    stage: z.nullable(z.enum(JOB_STAGES)),
    lastLocationAt: z.iso.datetime(),
    activeRequestId: z.nullable(z.string()),
  }),
});

export const liveEventSchema = z.discriminatedUnion("type", [
  requestEventSchema,
  providerEventSchema,
]);

export type RequestEvent = z.infer<typeof requestEventSchema>;
export type ProviderEvent = z.infer<typeof providerEventSchema>;
export type LiveEvent = z.infer<typeof liveEventSchema>;
