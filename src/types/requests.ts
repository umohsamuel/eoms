import type * as z from "zod/mini";
import type { REQUEST_SORT_FIELDS, REQUEST_STATUSES } from "@/constants/requests";
import type { requestListQuerySchema } from "@/schemas/request-list-query";
import type { Place } from "./geo";
import type { ProviderRef } from "./providers";

export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export type RequestSortField = (typeof REQUEST_SORT_FIELDS)[number];
export type RequestListQuery = z.infer<typeof requestListQuerySchema>;

export type ServiceRequest = {
  id: string;
  customer: string;
  service: string;
  status: RequestStatus;
  provider: ProviderRef | null;
  pickup: Place;
  destination: Place;
  createdAt: string;
  acceptedAt: string | null;
  closedAt: string | null;
  /** The name of whoever cancelled it. */
  cancelledBy: string | null;
  updatedAt: string;
  /**
   * The sequence number of the last event that changed the request. With it the
   * client can order API answers and live events against each other.
   */
  version: number;
};

/** A request in brief, without its addresses, for the charts. */
export type BoardItem = Omit<ServiceRequest, "pickup" | "destination">;

export type RequestSummary = Record<RequestStatus, number>;
