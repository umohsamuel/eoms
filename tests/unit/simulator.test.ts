import { describe, expect, it } from "vitest";
import { liveEventSchema, type LiveEvent } from "@/lib/contracts";
import { EventLedger } from "@/lib/realtime/event-ledger";
import { Simulator } from "@/server/simulator";
import { OperationsStore } from "@/server/store";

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

    // A client that saw only the first snapshot and the events ends up with the API's state.
    for (const provider of before.providers) {
      expect(ledger.reconcile(provider)).toEqual(
        store.listProviders().find(({ id }) => id === provider.id),
      );
    }
    for (const request of before.requests) {
      expect(ledger.reconcile(request)).toEqual(store.getRequest(request.id));
    }
  });

  it("moves requests forward while always leaving some pending", () => {
    const { store, before } = run(600);
    const completedBefore = before.requests.filter(({ status }) => status === "completed").length;
    expect(store.summary().completed).toBeGreaterThan(completedBefore);
    expect(store.summary().pending).toBeGreaterThanOrEqual(4);
  });
});
