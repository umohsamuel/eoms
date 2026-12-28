import { LOCATION_INTERVAL_MS } from "@/constants/live";
import { MINUTE } from "@/constants/time";
import { metersBetween } from "@/lib/geo";
import type { LiveEvent } from "@/schemas/live-event";
import type { Leg, Provider } from "@/types/providers";
import { createRandom } from "./random";
import { pickCustomer, pickRoute, requestId } from "./seed";
import type { OperationsStore } from "./store";
import { driveOn } from "./street-routes";

/** About twelve times as fast as in real life, so that a job takes minutes. */
const METERS_PER_TICK = 150;
const STOP_TICKS = 4;
const BREAK_TICKS = 8;
const ARRIVAL = { to_pickup: "at_pickup", to_destination: "at_destination" } as const;

const MIN_PENDING = 4;
const MAX_PENDING = 14;
const MAX_REQUESTS = 400;
const ACCEPT_EVERY_TICKS = 10;
const URGENCY: Record<string, number> = {
  "Medical delivery": 4,
  "Document run": 2,
  "Parcel courier": 1.5,
  "Furniture move": 1,
};
const SPELL_TICKS = 150;
const CREATE_EVERY_TICKS = { quiet: 36, busy: 13 };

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
  private standsUntil = new Map<string, number>();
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
    this.timer = setInterval(() => this.tick(), LOCATION_INTERVAL_MS);
    this.timer.unref?.();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  reset(): void {
    this.random = createRandom(7);
    this.standsUntil.clear();
    this.recent = [];
    this.ticks = 0;
  }

  tick(): void {
    this.ticks += 1;
    for (const provider of this.store.listProviders()) {
      if (provider.status === "offline" || this.isSilent(provider)) continue;
      this.advance(provider);
    }
    if (this.ticks % ACCEPT_EVERY_TICKS === 0) this.acceptMostPressing();
    const busy = Math.floor(this.ticks / SPELL_TICKS) % 2 === 1;
    if (this.ticks % CREATE_EVERY_TICKS[busy ? "busy" : "quiet"] === 0) this.createRequest();
    this.redeliver();
  }

  private isSilent(provider: Provider): boolean {
    return (
      provider.id === FLAKY_PROVIDER_ID && this.ticks % FLAKY_CYCLE_TICKS >= FLAKY_SILENT_FROM_TICK
    );
  }

  private isStanding({ id }: Provider): boolean {
    return this.ticks <= (this.standsUntil.get(id) ?? 0);
  }

  private stand(providerId: string, ticks: number): void {
    this.standsUntil.set(providerId, this.ticks + ticks);
  }

  /** To the pickup, a short stop, on to the destination, the hand-over, and a break. */
  private advance(provider: Provider): void {
    const { id, stage, leg, activeRequestId } = provider;
    const job = activeRequestId && this.store.getRequest(activeRequestId);
    if (!job || !stage || this.isStanding(provider)) {
      this.store.updateProvider(id, {});
    } else if (stage === "at_pickup") {
      this.drive(id, "to_destination", { from: job.pickup, to: job.destination, driven: 0 });
    } else if (stage === "at_destination") {
      this.finish(id, job.id);
    } else {
      this.drive(id, stage, leg);
    }
  }

  private drive(providerId: string, stage: keyof typeof ARRIVAL, leg: Leg): void {
    const { arrived, ...progress } = driveOn(leg, METERS_PER_TICK);
    if (arrived) this.stand(providerId, STOP_TICKS);
    this.store.updateProvider(providerId, {
      ...progress,
      stage: arrived ? ARRIVAL[stage] : stage,
    });
  }

  private finish(providerId: string, requestId: string): void {
    this.stand(providerId, BREAK_TICKS);
    this.store.updateRequest(requestId, { status: "completed" });
    this.store.updateProvider(providerId, {
      status: "available",
      activeRequestId: null,
      stage: null,
    });
  }

  private acceptMostPressing(): void {
    const free = this.store
      .listProviders()
      .filter(
        (provider) =>
          provider.status === "available" && !this.isSilent(provider) && !this.isStanding(provider),
      );
    const pending = this.store.listAllRequests().filter(({ status }) => status === "pending");
    if (free.length === 0 || pending.length <= MIN_PENDING) return;

    const newest = Math.max(...pending.map(({ createdAt }) => Date.parse(createdAt)));
    const [{ request }] = pending
      .map((request) => {
        const waited = newest - Date.parse(request.createdAt) + MINUTE;
        return { request, pressure: waited * URGENCY[request.service] * (0.5 + this.random()) };
      })
      .sort((a, b) => b.pressure - a.pressure);
    const { id, pickup } = request;
    const [nearest] = free.sort(
      (a, b) => metersBetween(a.position, pickup) - metersBetween(b.position, pickup),
    );
    this.store.updateRequest(id, {
      status: "accepted",
      provider: { id: nearest.id, name: nearest.name },
    });
    this.store.updateProvider(nearest.id, {
      status: "busy",
      activeRequestId: id,
      stage: "to_pickup",
      leg: { from: nearest.leg.to, to: pickup, driven: 0 },
    });
  }

  private createRequest(): void {
    if (this.store.requestCount >= MAX_REQUESTS) return;
    if (this.store.summary().pending >= MAX_PENDING) return;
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
