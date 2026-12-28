import type { PROVIDER_STATUSES } from "@/constants/providers";
import type { Coordinates } from "./geo";

export type ProviderStatus = (typeof PROVIDER_STATUSES)[number];

export type ProviderRef = { id: string; name: string };

export type Provider = ProviderRef & {
  vehicle: string;
  status: ProviderStatus;
  position: Coordinates;
  lastLocationAt: string;
  activeRequestId: string | null;
  /** The sequence number of the last event that changed the provider. */
  version: number;
};
