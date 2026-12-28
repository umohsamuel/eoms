import { z } from "zod";

/** Types and schemas shared by the mock API and the browser client. */

export const REQUEST_STATUSES = ["pending", "accepted", "completed", "cancelled"] as const;
export const PROVIDER_STATUSES = ["available", "busy", "offline"] as const;
export const REQUEST_SORT_FIELDS = [
  "id",
  "customer",
  "provider",
  "status",
  "createdAt",
  "updatedAt",
] as const;
export const PAGE_SIZES = [10, 20, 50] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export type ProviderStatus = (typeof PROVIDER_STATUSES)[number];
export type RequestSortField = (typeof REQUEST_SORT_FIELDS)[number];
export type SortOrder = "asc" | "desc";
export type Role = "admin" | "viewer";

export type User = { id: string; name: string; email: string; role: Role };

const coordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type Coordinates = z.infer<typeof coordinatesSchema>;
export type Place = Coordinates & { label: string };

const providerRefSchema = z.object({ id: z.string(), name: z.string() });
export type ProviderRef = z.infer<typeof providerRefSchema>;

/**
 * `version` is the sequence number of the last event that changed the entity.
 * It lets the client order API snapshots and live events against each other.
 */
export type ServiceRequest = {
  id: string;
  customer: string;
  service: string;
  status: RequestStatus;
  provider: ProviderRef | null;
  pickup: Place;
  destination: Place;
  createdAt: string;
  /** When a provider took the request. */
  acceptedAt: string | null;
  /** When it was completed or cancelled. */
  closedAt: string | null;
  updatedAt: string;
  version: number;
};

/** A request without its route: enough to count, group and time all of them at once. */
export type BoardItem = Omit<ServiceRequest, "pickup" | "destination">;

export type Provider = {
  id: string;
  name: string;
  vehicle: string;
  status: ProviderStatus;
  position: Coordinates;
  lastLocationAt: string;
  activeRequestId: string | null;
  version: number;
};

export const listQuerySchema = z.object({
  search: z.string().trim().max(100).default(""),
  status: z.enum(["all", ...REQUEST_STATUSES]).default("all"),
  sort: z.enum(REQUEST_SORT_FIELDS).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});
export type RequestListQuery = z.infer<typeof listQuerySchema>;

export type PageMeta = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};

export type RequestListResponse = { data: ServiceRequest[]; meta: PageMeta };
export type RequestSummary = Record<RequestStatus, number>;
export type RequestSummaryResponse = { data: RequestSummary };
export type RequestResponse = { data: ServiceRequest };
export type BoardResponse = { data: BoardItem[] };
export type ProvidersResponse = { data: Provider[]; meta: { serverTime: string } };
export type MeResponse = { user: User; expiresAt: string };

export type ApiErrorBody = {
  error: { code: string; message: string; currentStatus?: RequestStatus };
};

/**
 * Live events. `changes` always carries the entity's complete set of mutable
 * fields, so applying only the newest event is enough even if some were missed.
 */
const eventBase = {
  eventId: z.string().min(1),
  sequence: z.number().int().nonnegative(),
  occurredAt: z.iso.datetime(),
  entityId: z.string().min(1),
};

export const requestEventSchema = z.object({
  ...eventBase,
  type: z.enum(["request.created", "request.updated"]),
  changes: z.object({
    status: z.enum(REQUEST_STATUSES),
    provider: providerRefSchema.nullable(),
    acceptedAt: z.iso.datetime().nullable(),
    closedAt: z.iso.datetime().nullable(),
    updatedAt: z.iso.datetime(),
  }),
});

export const providerEventSchema = z.object({
  ...eventBase,
  type: z.literal("provider.updated"),
  changes: z.object({
    status: z.enum(PROVIDER_STATUSES),
    position: coordinatesSchema,
    lastLocationAt: z.iso.datetime(),
    activeRequestId: z.string().nullable(),
  }),
});

export const liveEventSchema = z.discriminatedUnion("type", [
  requestEventSchema,
  providerEventSchema,
]);
export type RequestEvent = z.infer<typeof requestEventSchema>;
export type ProviderEvent = z.infer<typeof providerEventSchema>;
export type LiveEvent = z.infer<typeof liveEventSchema>;
