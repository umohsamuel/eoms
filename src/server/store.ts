import { REQUEST_STATUSES } from "@/constants/requests";
import type { LiveEvent } from "@/schemas/live-event";
import type { PageMeta } from "@/types/api";
import type { Provider } from "@/types/providers";
import type {
  BoardItem,
  RequestListQuery,
  RequestSortField,
  RequestStatus,
  RequestSummary,
  ServiceRequest,
} from "@/types/requests";
import { createSeed, requestId } from "./seed";

/** The oldest closed requests make room for new ones, so that a server can run for days. */
const KEPT_REQUESTS = 400;

type Listener = (event: LiveEvent) => void;

export type CancelResult =
  | { outcome: "cancelled"; request: ServiceRequest }
  | { outcome: "not_found" }
  | { outcome: "conflict"; request: ServiceRequest };

/**
 * In-memory source of truth. The API handlers and the simulator both write
 * through it, and every write emits an event, so REST and live data cannot drift.
 */
export class OperationsStore {
  private requests = new Map<string, ServiceRequest>();
  private providers = new Map<string, Provider>();
  private listeners = new Set<Listener>();
  private sequence = 0;
  private created = 0;
  private quiet = false;

  constructor(private readonly now: () => number = Date.now) {
    this.reset();
  }

  reset(): void {
    // Starting from the clock keeps sequences increasing across a restart, so a
    // tab that stayed open does not mistake the new server's events for old ones.
    this.sequence = Math.max(this.sequence + 1, this.now());
    const seed = createSeed(this.now());
    const version = this.sequence;
    this.requests = new Map(seed.requests.map((r) => [r.id, { ...r, version }]));
    this.created = this.requests.size;
    this.providers = new Map(seed.providers.map((p) => [p.id, { ...p, version }]));
  }

  get currentSequence(): number {
    return this.sequence;
  }

  get requestCount(): number {
    return this.requests.size;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  broadcast(event: LiveEvent): void {
    if (this.quiet) return;
    for (const listener of [...this.listeners]) listener(event);
  }

  /** For changes that clients hear about in another way. */
  withoutEvents(change: () => void): void {
    this.quiet = true;
    try {
      change();
    } finally {
      this.quiet = false;
    }
  }

  getRequest(id: string): ServiceRequest | undefined {
    return this.requests.get(id);
  }

  listAllRequests(): ServiceRequest[] {
    return [...this.requests.values()];
  }

  board(): BoardItem[] {
    return this.listAllRequests().map((request) => ({
      id: request.id,
      customer: request.customer,
      service: request.service,
      status: request.status,
      provider: request.provider,
      createdAt: request.createdAt,
      acceptedAt: request.acceptedAt,
      closedAt: request.closedAt,
      cancelledBy: request.cancelledBy,
      updatedAt: request.updatedAt,
      version: request.version,
    }));
  }

  listProviders(): Provider[] {
    return [...this.providers.values()];
  }

  summary(): RequestSummary {
    const counts: RequestSummary = { pending: 0, accepted: 0, completed: 0, cancelled: 0 };
    for (const request of this.requests.values()) counts[request.status] += 1;
    return counts;
  }

  /** Every request that matches the search and the status, in order. */
  findRequests(query: Omit<RequestListQuery, "page" | "pageSize">): ServiceRequest[] {
    const needle = query.search.toLowerCase();
    const matches = this.listAllRequests().filter(
      (request) =>
        (query.status === "all" || request.status === query.status) &&
        (needle === "" ||
          [request.id, request.customer, request.provider?.name ?? ""].some((text) =>
            text.toLowerCase().includes(needle),
          )),
    );
    return matches.sort((a, b) => compareRequests(a, b, query.sort, query.order));
  }

  queryRequests(query: RequestListQuery): { data: ServiceRequest[]; meta: PageMeta } {
    const matches = this.findRequests(query);
    const totalPages = Math.max(1, Math.ceil(matches.length / query.pageSize));
    // Live changes can shrink a filtered list under the user, so clamp to the last page.
    const page = Math.min(query.page, totalPages);
    const start = (page - 1) * query.pageSize;
    return {
      data: matches.slice(start, start + query.pageSize),
      meta: { page, pageSize: query.pageSize, totalItems: matches.length, totalPages },
    };
  }

  /** Check and write happen in one synchronous step, so two cancels cannot both succeed. */
  cancelRequest(id: string, by: string): CancelResult {
    const request = this.requests.get(id);
    if (!request) return { outcome: "not_found" };
    if (request.status !== "pending") return { outcome: "conflict", request };
    const changes = { status: "cancelled", cancelledBy: by } as const;
    return { outcome: "cancelled", request: this.updateRequest(id, changes) };
  }

  createRequest(
    input: Pick<ServiceRequest, "customer" | "service" | "pickup" | "destination">,
  ): ServiceRequest {
    const timestamp = this.timestamp();
    const request: ServiceRequest = {
      ...input,
      id: requestId(this.created++),
      status: "pending",
      provider: null,
      createdAt: timestamp,
      acceptedAt: null,
      closedAt: null,
      cancelledBy: null,
      updatedAt: timestamp,
      version: ++this.sequence,
    };
    this.requests.set(request.id, request);
    if (this.requests.size > KEPT_REQUESTS) this.forgetOldestClosed();
    this.emitRequest("request.created", request);
    return request;
  }

  private forgetOldestClosed(): void {
    const oldest = this.listAllRequests().find(({ closedAt }) => closedAt !== null);
    if (oldest) this.requests.delete(oldest.id);
  }

  updateRequest(
    id: string,
    changes: Partial<Pick<ServiceRequest, "status" | "provider" | "cancelledBy">>,
  ): ServiceRequest {
    const current = this.requests.get(id);
    if (!current) throw new Error(`Unknown request ${id}`);
    const timestamp = this.timestamp();
    const next: ServiceRequest = {
      ...current,
      ...changes,
      ...milestone(changes.status, timestamp),
      updatedAt: timestamp,
      version: ++this.sequence,
    };
    this.requests.set(id, next);
    this.emitRequest("request.updated", next);
    return next;
  }

  updateProvider(
    id: string,
    changes: Partial<
      Pick<Provider, "status" | "position" | "trail" | "leg" | "stage" | "activeRequestId">
    >,
  ): Provider {
    const current = this.providers.get(id);
    if (!current) throw new Error(`Unknown provider ${id}`);
    const next = {
      ...current,
      trail: [changes.position ?? current.position],
      ...changes,
      lastLocationAt: this.timestamp(),
      version: ++this.sequence,
    };
    this.providers.set(id, next);
    this.broadcast({
      eventId: `evt-${next.version}`,
      sequence: next.version,
      occurredAt: next.lastLocationAt,
      entityId: id,
      type: "provider.updated",
      changes: {
        status: next.status,
        position: next.position,
        trail: next.trail,
        leg: next.leg,
        stage: next.stage,
        lastLocationAt: next.lastLocationAt,
        activeRequestId: next.activeRequestId,
      },
    });
    return next;
  }

  private emitRequest(type: "request.created" | "request.updated", request: ServiceRequest): void {
    this.broadcast({
      eventId: `evt-${request.version}`,
      sequence: request.version,
      occurredAt: request.updatedAt,
      entityId: request.id,
      type,
      changes: {
        status: request.status,
        provider: request.provider,
        acceptedAt: request.acceptedAt,
        closedAt: request.closedAt,
        cancelledBy: request.cancelledBy,
        updatedAt: request.updatedAt,
      },
    });
  }

  private timestamp(): string {
    return new Date(this.now()).toISOString();
  }
}

function milestone(
  status: RequestStatus | undefined,
  timestamp: string,
): Partial<Pick<ServiceRequest, "acceptedAt" | "closedAt">> {
  if (status === "accepted") return { acceptedAt: timestamp };
  if (status === "completed" || status === "cancelled") return { closedAt: timestamp };
  return {};
}

function compareRequests(
  a: ServiceRequest,
  b: ServiceRequest,
  field: RequestSortField,
  order: "asc" | "desc",
): number {
  const direction = order === "asc" ? 1 : -1;
  if (field === "provider" && (!a.provider || !b.provider)) {
    if (a.provider || b.provider) return a.provider ? -1 : 1;
  }
  const primary =
    field === "status"
      ? REQUEST_STATUSES.indexOf(a.status) - REQUEST_STATUSES.indexOf(b.status)
      : sortText(a, field).localeCompare(sortText(b, field), "en", { numeric: true });
  return primary * direction || a.id.localeCompare(b.id, "en", { numeric: true });
}

function sortText(request: ServiceRequest, field: Exclude<RequestSortField, "status">): string {
  return field === "provider" ? (request.provider?.name ?? "") : request[field];
}
