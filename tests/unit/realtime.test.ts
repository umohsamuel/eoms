import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LOCATION_STALE_AFTER_MS, SILENCE_LIMIT_MS } from "@/constants/live";
import { QUERY_KEYS } from "@/constants/query-keys";
import { safeReturnPath } from "@/lib/navigation";
import { applyEventToCache, resynchronise } from "@/realtime/apply-event";
import { EventLedger } from "@/realtime/event-ledger";
import { LiveConnection } from "@/realtime/live-connection";
import { isStale } from "@/realtime/staleness";
import type { LiveEvent } from "@/schemas/live-event";
import { OperationsStore } from "@/server/store";
import type { Provider } from "@/types/providers";
import type { BoardItem, ServiceRequest } from "@/types/requests";
import { FakeEventSource } from "./fake-event-source";

const TIME = "2026-01-01T10:00:00.000Z";
const DEPOT = { label: "Depot", lat: 51.5, lng: -0.1 };

/** Whatever else a location report has to say. */
const PARKED = {
  trail: [{ lat: DEPOT.lat, lng: DEPOT.lng }],
  leg: { from: DEPOT, to: DEPOT, driven: 0 },
  stage: null,
};

function providerEvent(sequence: number, lat: number, eventId = `evt-${sequence}`): LiveEvent {
  return {
    eventId,
    sequence,
    occurredAt: TIME,
    entityId: "PRV-01",
    type: "provider.updated",
    changes: {
      ...PARKED,
      status: "available",
      position: { lat, lng: 0 },
      lastLocationAt: TIME,
      activeRequestId: null,
    },
  };
}

function requestEvent(
  id: string,
  sequence: number,
  status: ServiceRequest["status"],
): LiveEvent {
  return {
    eventId: `evt-${sequence}`,
    sequence,
    occurredAt: TIME,
    entityId: id,
    type: "request.updated",
    changes: { status, provider: null, updatedAt: TIME, acceptedAt: null, closedAt: null, cancelledBy: null },
  };
}

const provider = (version: number, lat: number): Provider => ({
  id: "PRV-01",
  name: "Nadia Osei",
  vehicle: "Van",
  ...PARKED,
  status: "available",
  position: { lat, lng: 0 },
  lastLocationAt: TIME,
  activeRequestId: null,
  version,
});

describe("EventLedger", () => {
  it("applies a new event once and ignores its duplicate", () => {
    const ledger = new EventLedger();
    expect(ledger.accept(providerEvent(10, 51))).toBe("applied");
    expect(ledger.accept(providerEvent(10, 51))).toBe("duplicate");
  });

  it("ignores an older event that arrives late under a new ID", () => {
    const ledger = new EventLedger();
    ledger.accept(providerEvent(10, 52));
    expect(ledger.accept(providerEvent(8, 50, "evt-late"))).toBe("outdated");
    expect(ledger.reconcile(provider(1, 0)).position.lat).toBe(52);
  });

  it("does not let a slow API response undo a newer event", () => {
    const ledger = new EventLedger();
    ledger.accept(providerEvent(10, 52));
    expect(ledger.reconcile(provider(9, 50))).toMatchObject({ version: 10, position: { lat: 52 } });
  });

  it("does not let an old event undo a newer API response", () => {
    const ledger = new EventLedger();
    ledger.reconcile(provider(20, 53));
    expect(ledger.accept(providerEvent(19, 50))).toBe("outdated");
    expect(ledger.accept(providerEvent(20, 53))).toBe("duplicate");
  });
});

describe("applyEventToCache", () => {
  it("updates a request in every view of it, and refuses to go backwards", () => {
    const [request] = new OperationsStore()
      .listAllRequests()
      .map((item): ServiceRequest => ({ ...item, status: "pending", version: 5 }));
    const queryClient = new QueryClient();
    const listKey = [...QUERY_KEYS.requestLists, { page: 1 }];
    queryClient.setQueryData(listKey, { data: [request], meta: {} });
    queryClient.setQueryData(QUERY_KEYS.requestDetail(request.id), request);
    queryClient.setQueryData(QUERY_KEYS.requestBoard, [request]);
    const shown = () => [
      queryClient.getQueryData<{ data: ServiceRequest[] }>(listKey)?.data[0].status,
      queryClient.getQueryData<ServiceRequest>(QUERY_KEYS.requestDetail(request.id))?.status,
      queryClient.getQueryData<BoardItem[]>(QUERY_KEYS.requestBoard)?.[0].status,
    ];

    applyEventToCache(queryClient, requestEvent(request.id, 7, "accepted"));
    expect(shown()).toEqual(["accepted", "accepted", "accepted"]);
    applyEventToCache(queryClient, requestEvent(request.id, 6, "pending"));
    expect(shown()).toEqual(["accepted", "accepted", "accepted"]);
  });
});

describe("resynchronise", () => {
  function setup() {
    const queryClient = new QueryClient();
    const answers: ((lat: number) => void)[] = [];
    const observer = new QueryObserver(queryClient, {
      queryKey: QUERY_KEYS.providers,
      queryFn: () => new Promise<number>((resolve) => answers.push(resolve)),
    });
    observer.subscribe(() => {});
    const settle = () => new Promise((resolve) => setTimeout(resolve));
    return { queryClient, answers, shown: () => observer.getCurrentResult().data, settle };
  }

  it("asks again after a first answer that may be older than the stream", async () => {
    const { queryClient, answers, shown, settle } = setup();
    const done = resynchronise(queryClient);
    expect(answers).toHaveLength(1);

    answers[0](51);
    await settle();
    expect(shown()).toBe(51);
    expect(answers).toHaveLength(2);

    answers[1](52);
    await done;
    expect(shown()).toBe(52);
    expect(answers).toHaveLength(2);
  });

  it("asks once when the data was already on screen", async () => {
    const { queryClient, answers, shown, settle } = setup();
    answers[0](51);
    await settle();
    const done = resynchronise(queryClient);
    expect(answers).toHaveLength(2);
    answers[1](52);
    await done;
    expect(shown()).toBe(52);
    expect(answers).toHaveLength(2);
  });
});

describe("LiveConnection", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeEventSource.instances = [];
  });
  afterEach(() => vi.useRealTimers());

  function setup() {
    const ledger = new EventLedger();
    const onResync = vi.fn();
    const onFailure = vi.fn();
    const onSessionExpired = vi.fn();
    const connection = new LiveConnection({
      createSource: () => new FakeEventSource().asEventSource(),
      onEvent: (event) => ledger.accept(event),
      onResync,
      onFailure,
      onSessionExpired,
    });
    connection.start();
    return { connection, onResync, onFailure, onSessionExpired };
  }

  it("counts applied, duplicate and outdated events, and skips malformed ones", () => {
    const { connection } = setup();
    const source = FakeEventSource.latest;
    source.emit("hello");
    source.emit("update", providerEvent(10, 51));
    source.emit("update", providerEvent(10, 51));
    source.emit("update", providerEvent(9, 50));
    source.emit("update", { nonsense: true });
    expect(connection.getSnapshot()).toMatchObject({
      status: "live",
      counts: { applied: 1, duplicate: 1, outdated: 1 },
    });
  });

  it("reconnects after a failure and resynchronises with the API", () => {
    const { connection, onResync, onFailure } = setup();
    FakeEventSource.latest.emit("hello");
    expect(onResync).toHaveBeenCalledTimes(1);

    const failed = FakeEventSource.latest;
    failed.onerror?.();
    expect(failed.closed).toBe(true);
    expect(connection.getSnapshot().status).toBe("reconnecting");
    expect(onFailure).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1_000);
    expect(FakeEventSource.latest).not.toBe(failed);
    FakeEventSource.latest.emit("hello");
    expect(connection.getSnapshot().status).toBe("live");
    expect(onResync).toHaveBeenCalledTimes(2);
  });

  it("treats a silent connection as lost, but a heartbeat keeps it alive", () => {
    const { connection } = setup();
    FakeEventSource.latest.emit("hello");
    vi.advanceTimersByTime(SILENCE_LIMIT_MS - 1_000);
    FakeEventSource.latest.emit("heartbeat");
    vi.advanceTimersByTime(SILENCE_LIMIT_MS - 1_000);
    expect(connection.getSnapshot().status).toBe("live");
    vi.advanceTimersByTime(2_000);
    expect(connection.getSnapshot().status).toBe("reconnecting");
  });

  it("stays closed while paused and after the session expires", () => {
    const { connection, onSessionExpired } = setup();
    connection.pause();
    vi.advanceTimersByTime(60_000);
    expect(FakeEventSource.instances).toHaveLength(1);
    expect(connection.getSnapshot().status).toBe("paused");

    connection.start();
    FakeEventSource.latest.emit("session_expired");
    vi.advanceTimersByTime(60_000);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
    expect(FakeEventSource.instances).toHaveLength(2);
  });
});

it("marks a location stale only after the limit", () => {
  const reported = Date.parse(TIME);
  expect(isStale(TIME, reported + LOCATION_STALE_AFTER_MS)).toBe(false);
  expect(isStale(TIME, reported + LOCATION_STALE_AFTER_MS + 1)).toBe(true);
});

it.each([
  ["/requests/REQ-1001?tab=1", "/requests/REQ-1001?tab=1"],
  ["https://evil.example", "/dashboard"],
  ["//evil.example", "/dashboard"],
  ["/\\evil.example", "/dashboard"],
  ["/login", "/dashboard"],
  [null, "/dashboard"],
])("safeReturnPath(%s) stays on this site", (input, expected) => {
  expect(safeReturnPath(input)).toBe(expected);
});
