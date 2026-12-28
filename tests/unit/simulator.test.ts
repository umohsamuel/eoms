import { describe, expect, it } from "vitest";
import { JOB_STAGES } from "@/constants/providers";
import { metersBetween, samePoint } from "@/lib/geo";
import { slicePath } from "@/lib/path";
import { EventLedger } from "@/realtime/event-ledger";
import { type LiveEvent, liveEventSchema, type ProviderEvent } from "@/schemas/live-event";
import { Simulator } from "@/server/simulator";
import { OperationsStore } from "@/server/store";
import { findStreetRoute } from "@/server/street-routes";

function run(ticks: number) {
  let time = Date.UTC(2026, 0, 1);
  const store = new OperationsStore(() => time);
  const before = { requests: store.listAllRequests(), providers: store.listProviders() };
  const simulator = new Simulator(store);
  const events: LiveEvent[] = [];
  store.subscribe((event) => events.push(event));
  for (let i = 0; i < ticks; i += 1) {
    time += 2_000;
    simulator.tick();
  }
  return { store, events, before };
}

/** What each courier reported, in order and without the repeats. */
function reports(events: LiveEvent[]): Map<string, ProviderEvent["changes"][]> {
  const ledger = new EventLedger();
  const byCourier = new Map<string, ProviderEvent["changes"][]>();
  for (const event of events) {
    if (event.type !== "provider.updated" || ledger.accept(event) !== "applied") continue;
    byCourier.set(event.entityId, [...(byCourier.get(event.entityId) ?? []), event.changes]);
  }
  return byCourier;
}

describe("Simulator", () => {
  it("produces the same events on every run", () => {
    expect(run(120).events).toEqual(run(120).events);
  });

  it("emits valid events, including duplicates and late ones", () => {
    const { events } = run(60);
    for (const event of events) expect(liveEventSchema.safeParse(event).success).toBe(true);
    const ledger = new EventLedger();
    const verdicts = new Set(events.map((event) => ledger.accept(event)));
    expect(verdicts).toEqual(new Set(["applied", "duplicate", "outdated"]));
  });

  it("keeps API state and the event stream in step", () => {
    const { store, events, before } = run(300);
    const ledger = new EventLedger();
    events.forEach((event) => ledger.accept(event));

    for (const provider of before.providers) {
      expect(ledger.reconcile(provider)).toEqual(
        store.listProviders().find(({ id }) => id === provider.id),
      );
    }
    for (const request of before.requests) {
      expect(ledger.reconcile(request)).toEqual(store.getRequest(request.id));
    }
  });

  it("moves couriers along the streets, without a gap between two reports", () => {
    const { events, before } = run(400);
    for (const [id, changes] of reports(events)) {
      let { position } = before.providers.find((provider) => provider.id === id)!;
      for (const { trail, leg, ...report } of changes) {
        expect(metersBetween(position, trail[0])).toBeLessThan(2);
        const street = findStreetRoute(leg.from, leg.to)!;
        const [there] = slicePath(street, leg.driven, leg.driven);
        expect(metersBetween(report.position, there)).toBeLessThan(2);
        expect(trail.at(-1)).toEqual(report.position);
        position = report.position;
      }
    }
  });

  it("ends a job at its destination, where the courier waits for the next one", () => {
    const { store, events } = run(400);
    let finished = 0;
    for (const changes of reports(events).values()) {
      changes.forEach((report, index) => {
        const last = changes[index - 1];
        if (report.activeRequestId === null && last) {
          expect(report.position).toEqual(last.position);
        }
        if (!last?.activeRequestId || report.activeRequestId) return;
        const job = store.getRequest(last.activeRequestId)!;
        expect(job.status).toBe("completed");
        expect(samePoint(report.position, job.destination)).toBe(true);
        expect(last.stage).toBe("at_destination");
        finished += 1;
      });
    }
    expect(finished).toBeGreaterThan(5);
  });

  it("goes through every stage of a job in order", () => {
    const { events, before } = run(400);
    const newJobs = new Set(before.requests.filter((r) => r.status === "pending").map((r) => r.id));
    const stages = new Map<string, string[]>();
    for (const changes of reports(events).values()) {
      for (const { activeRequestId, stage } of changes) {
        if (!activeRequestId || !stage || !newJobs.has(activeRequestId)) continue;
        const seen = stages.get(activeRequestId) ?? [];
        if (seen.at(-1) !== stage) stages.set(activeRequestId, [...seen, stage]);
      }
    }
    const finished = [...stages.values()].filter((seen) => seen.at(-1) === JOB_STAGES.at(-1));
    expect(finished.length).toBeGreaterThan(3);
    for (const seen of finished) expect(seen).toEqual([...JOB_STAGES]);
  });

  it("moves requests forward while always leaving some pending", () => {
    const { store, before } = run(600);
    const completedBefore = before.requests.filter(({ status }) => status === "completed").length;
    expect(store.summary().completed).toBeGreaterThan(completedBefore);
    expect(store.summary().pending).toBeGreaterThanOrEqual(4);
  });

  it("still has work for everyone after half a day", () => {
    const { store } = run(20_000);
    const ids = store.listAllRequests().map(({ id }) => id);
    expect(ids.length).toBeLessThanOrEqual(400);
    expect(Number(ids.at(-1)!.slice(4))).toBeGreaterThan(1_600);
    expect(store.summary().accepted).toBeGreaterThan(3);
  }, 30_000);
});
