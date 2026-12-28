import { describe, expect, it } from "vitest";
import { ticksUpTo } from "@/components/charts/ticks";
import {
  auditTrail,
  closedInLastHour,
  countsByArrival,
  countsByService,
  LATEST_JOBS,
  openOverTime,
  usualWait,
  waitByService,
  waitingLongest,
} from "@/features/overview/insights";
import { providerRecords } from "@/features/providers/provider-records";
import { countsAt, lastChange, statusAt, toLife } from "@/lib/request-life";
import type { BoardItem, RequestStatus, RequestSummary } from "@/types/requests";

const START = Date.parse("2026-01-01T10:00:00.000Z");
const at = (minutes: number) => START + minutes * 60_000;
const iso = (minutes: number | undefined) =>
  minutes === undefined ? null : new Date(at(minutes)).toISOString();

type Times = { created: number; accepted?: number; closed?: number };

function life(id: string, status: RequestStatus, times: Times, service = "Parcel courier") {
  const item: BoardItem = {
    id,
    customer: `Customer ${id}`,
    service,
    status,
    provider: times.accepted === undefined ? null : { id: "PRV-01", name: "Nadia Osei" },
    createdAt: iso(times.created)!,
    acceptedAt: iso(times.accepted),
    closedAt: iso(times.closed),
    cancelledBy: status === "cancelled" ? "Avery Stone" : null,
    updatedAt: iso(times.closed ?? times.accepted ?? times.created)!,
    version: 1,
  };
  return toLife(item);
}

const counts = (some: Partial<RequestSummary>): RequestSummary => ({
  pending: 0,
  accepted: 0,
  completed: 0,
  cancelled: 0,
  ...some,
});

const done = life("A", "completed", { created: 0, accepted: 10, closed: 30 });
const dropped = life("B", "cancelled", { created: 5, closed: 12 });
const moving = life("C", "accepted", { created: 8, accepted: 28 }, "Medical delivery");
const waiting = life("D", "pending", { created: 20 }, "Medical delivery");
const lives = [done, dropped, moving, waiting];

describe("the life of a request", () => {
  it("knows which status a request had at any moment", () => {
    const seen = [-1, 0, 9, 10, 29, 30].map((minute) => statusAt(done, at(minute)));
    expect(seen).toEqual([null, "pending", "pending", "accepted", "accepted", "completed"]);
    expect(statusAt(dropped, at(11))).toBe("pending");
    expect(statusAt(dropped, at(12))).toBe("cancelled");
  });

  it("counts only the requests that existed", () => {
    expect(countsAt(lives, at(6))).toEqual(counts({ pending: 2 }));
    expect(countsAt(lives, at(31))).toEqual(
      counts({ pending: 1, accepted: 1, completed: 1, cancelled: 1 }),
    );
  });

  it("knows when something last happened, whatever has yet to happen", () => {
    expect(lastChange(lives)).toBe(at(30));
    expect(lastChange([waiting])).toBe(at(20));
    expect(lastChange([])).toBe(0);
  });
});

describe("the charts", () => {
  it("samples open requests up to and including the last moment", () => {
    expect(openOverTime(lives, at(0), at(30), 3)).toEqual([
      { time: at(10), pending: 2, accepted: 1 },
      { time: at(20), pending: 2, accepted: 1 },
      { time: at(30), pending: 1, accepted: 1 },
    ]);
  });

  it("puts each request in the slot it arrived in, with no gaps between slots", () => {
    expect(countsByArrival(lives, at(31), at(31))).toEqual([
      { start: at(0), end: at(10), counts: counts({ accepted: 1, completed: 1, cancelled: 1 }) },
      { start: at(10), end: at(20), counts: counts({}) },
      { start: at(20), end: at(30), counts: counts({ pending: 1 }) },
      { start: at(30), end: at(40), counts: counts({}) },
    ]);
  });

  it("goes back in time without losing a slot or a service", () => {
    expect(countsByArrival(lives, at(6), at(31)).map((slot) => slot.counts.pending)).toEqual([
      2, 0, 0, 0,
    ]);
    expect(countsByService(lives, at(6))).toEqual([
      { service: "Medical delivery", counts: counts({}) },
      { service: "Parcel courier", counts: counts({ pending: 2 }) },
    ]);
  });

  it.each([
    [0, [0, 1]],
    [3, [0, 1, 2, 3]],
    [12, [0, 5, 10, 15]],
    [40, [0, 10, 20, 30, 40]],
    [130, [0, 50, 100, 150]],
  ])("labels an axis up to %i with whole, round numbers", (highest, ticks) => {
    expect(ticksUpTo(highest)).toEqual(ticks);
  });
});

describe("the figures", () => {
  it("lists who has waited longest first, now or earlier", () => {
    const later = life("E", "pending", { created: 25 });
    const ids = (time?: number) => waitingLongest([later, ...lives], time).map(({ item }) => item.id);
    expect(ids()).toEqual(["D", "E"]);
    expect(ids(at(9))).toEqual(["A", "B", "C"]);
  });

  it("counts what closed in the hour before a moment", () => {
    expect(closedInLastHour(lives, "completed", at(30))).toBe(1);
    expect(closedInLastHour(lives, "completed", at(29))).toBe(0);
    expect(closedInLastHour(lives, "completed", at(90))).toBe(0);
    expect(closedInLastHour(lives, "cancelled", at(30))).toBe(1);
  });

  it("measures the usual wait from the requests that were accepted by then", () => {
    expect(usualWait(lives)).toBe(15);
    expect(usualWait(lives, at(10))).toBe(10);
    expect(usualWait(lives, at(9))).toBeNull();
  });

  it("looks only at the latest jobs, so an old backlog stops counting", () => {
    const slow = life("slow", "accepted", { created: 0, accepted: 60 });
    const quick = Array.from({ length: LATEST_JOBS }, (_, index) =>
      life(`quick-${index}`, "accepted", { created: 60 + index, accepted: 63 + index }),
    );
    expect(usualWait([...quick, slow])).toBe(3);
  });

  it("compares the wait of each service, slowest first", () => {
    const second = life("F", "accepted", { created: 0, accepted: 4 });
    const none = life("G", "pending", { created: 0 }, "Document run");
    expect(waitByService([...lives, second, none])).toEqual([
      { service: "Medical delivery", usual: 20, low: 20, high: 20 },
      { service: "Parcel courier", usual: 7, low: 5.5, high: 8.5 },
    ]);
  });

  it("lists every change from newest to oldest, with who made it and how long it took", () => {
    const trail = auditTrail(lives);
    expect(trail.map(({ time }) => time)).toEqual(trail.map(({ time }) => time).sort((a, b) => b - a));
    const of = (id: string) =>
      trail.filter(({ item }) => item.id === id).map(({ status, role, after }) => [status, role, after / 60_000]);
    expect(of("A")).toEqual([
      ["completed", "Provider", 20],
      ["accepted", "Provider", 10],
      ["pending", "Customer", 0],
    ]);
    expect(trail.find(({ status }) => status === "cancelled")).toMatchObject({ who: "Avery Stone" });
    expect(of("D")).toEqual([["pending", "Customer", 0]]);
  });

  it("credits a provider with finished jobs only", () => {
    expect(providerRecords(lives)).toEqual(
      new Map([["PRV-01", { completed: 1, medianMinutes: 20 }]]),
    );
  });
});
