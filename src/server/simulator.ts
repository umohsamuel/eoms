import type { Coordinates, LiveEvent, Provider } from "@/lib/contracts";
import { createRandom } from "./random";
import { pickCustomer, pickRoute, requestId, round } from "./seed";
import type { OperationsStore } from "./store";

const TICK_MS = 2_000;
/** Roughly 150 m of travel per tick. */
const STEP_DEGREES = 0.0018;
/** The simulator never drains the queue below this, so there is always something to cancel. */
const MIN_PENDING = 4;
const REFILL_BELOW = 8;
const MAX_REQUESTS = 250;

/** This provider's tracker drops out for part of every cycle, to show stale locations. */
const FLAKY_PROVIDER_ID = "PRV-03";
const FLAKY_CYCLE_TICKS = 45;
const FLAKY_SILENT_FROM_TICK = 25;

/**
 * Deterministic event source. Given the same number of ticks it always makes the
 * same changes. It also re-sends some events late or twice, as a real transport might.
 */
export class Simulator {
  private random = createRandom(7);
  private waypoints = new Map<string, Coordinates[]>();
  private recent: LiveEvent[] = [];
  private ticks = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly store: OperationsStore) {
    store.subscribe((event) => {
      if (event.type !== "provider.updated") return;
      this.recent = [...this.recent.slice(-39), event];
    });
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), TICK_MS);
    this.timer.unref?.();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  reset(): void {
    this.random = createRandom(7);
    this.waypoints.clear();
    this.recent = [];
    this.ticks = 0;
  }

  tick(): void {
    this.ticks += 1;
    for (const provider of this.store.listProviders()) {
      if (provider.status === "offline" || this.isSilent(provider)) continue;
      this.advance(provider);
    }
    if (this.ticks % 4 === 0) this.acceptOldestPending();
    if (this.ticks % 5 === 0) this.refillQueue();
    this.redeliver();
  }

  private isSilent(provider: Provider): boolean {
    return (
      provider.id === FLAKY_PROVIDER_ID && this.ticks % FLAKY_CYCLE_TICKS >= FLAKY_SILENT_FROM_TICK
    );
  }

  private advance(provider: Provider): void {
    const route = this.waypoints.get(provider.id) ?? this.planRoute(provider);
    const [target, ...rest] = route;
    const position = stepTowards(provider.position, target);
    const arrived = position.lat === target.lat && position.lng === target.lng;
    const remaining = arrived ? rest : route;

    if (remaining.length > 0) {
      this.waypoints.set(provider.id, remaining);
      this.store.updateProvider(provider.id, { position });
      return;
    }

    this.waypoints.delete(provider.id);
    if (provider.activeRequestId) {
      this.store.updateRequest(provider.activeRequestId, { status: "completed" });
    }
    this.store.updateProvider(provider.id, {
      position,
      status: "available",
      activeRequestId: null,
    });
  }

  private planRoute(provider: Provider): Coordinates[] {
    const active = provider.activeRequestId && this.store.getRequest(provider.activeRequestId);
    if (active) return [toCoordinates(active.pickup), toCoordinates(active.destination)];
    return [toCoordinates(pickRoute(this.random).pickup)];
  }

  private acceptOldestPending(): void {
    const pending = this.store
      .listAllRequests()
      .filter((request) => request.status === "pending")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const provider = this.store
      .listProviders()
      .find((candidate) => candidate.status === "available" && !this.isSilent(candidate));
    if (!provider || pending.length <= MIN_PENDING) return;

    const [request] = pending;
    this.store.updateRequest(request.id, {
      status: "accepted",
      provider: { id: provider.id, name: provider.name },
    });
    this.waypoints.delete(provider.id);
    this.store.updateProvider(provider.id, { status: "busy", activeRequestId: request.id });
  }

  private refillQueue(): void {
    if (this.store.requestCount >= MAX_REQUESTS) return;
    if (this.store.summary().pending >= REFILL_BELOW) return;
    this.store.createRequest({
      id: requestId(this.store.requestCount),
      ...pickCustomer(this.random),
      ...pickRoute(this.random),
    });
  }

  private redeliver(): void {
    const newest = this.recent.at(-1);
    const oldest = this.recent.at(0);
    if (newest && this.ticks % 6 === 0) this.store.broadcast(newest);
    if (oldest && this.ticks % 9 === 0) {
      // Same payload under a new ID: only its sequence number reveals that it is old.
      this.store.broadcast({ ...oldest, eventId: `${oldest.eventId}-late-${this.ticks}` });
    }
  }
}

function toCoordinates({ lat, lng }: Coordinates): Coordinates {
  return { lat, lng };
}

function stepTowards(from: Coordinates, to: Coordinates): Coordinates {
  const dLat = to.lat - from.lat;
  const dLng = to.lng - from.lng;
  const distance = Math.hypot(dLat, dLng);
  if (distance <= STEP_DEGREES) return { ...to };
  const ratio = STEP_DEGREES / distance;
  return { lat: round(from.lat + dLat * ratio), lng: round(from.lng + dLng * ratio) };
}
