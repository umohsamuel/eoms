import type * as z from "zod/mini";
import type { JOB_STAGES, PROVIDER_STATUSES } from "@/constants/providers";
import type { legSchema } from "@/schemas/live-event";
import type { Coordinates } from "./geo";

export type ProviderStatus = (typeof PROVIDER_STATUSES)[number];
export type JobStage = (typeof JOB_STAGES)[number];

/** The way from one stop to the next. A courier who stands still is at its end. */
export type Leg = z.infer<typeof legSchema>;

export type ProviderRef = { id: string; name: string };

export type Provider = ProviderRef & {
  vehicle: string;
  status: ProviderStatus;
  position: Coordinates;
  /** The streets since the previous report, up to and including `position`. */
  trail: Coordinates[];
  leg: Leg;
  /** How far the courier is with the job. `null` without one. */
  stage: JobStage | null;
  lastLocationAt: string;
  activeRequestId: string | null;
  /** The sequence number of the last event that changed the provider. */
  version: number;
};
