import { describe, expect, it } from "vitest";
import { providerRecords } from "@/features/providers/provider-records";
import {
  countsAt,
  groupBy,
  lastChange,
  LATEST_JOBS,
  openOverTime,
  recentActivity,
  statusAt,
  timeToAccept,
  toLife,
  waitingLongest,
} from "@/lib/insights";
import type { BoardItem, RequestStatus } from "@/types/requests";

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
    updatedAt: iso(times.closed ?? times.accepted ?? times.created)!,
    version: 1,
  };
  return toLife(item);
}

const done = life("A", "completed", { created: 0, accepted: 10, closed: 30 });
const dropped = life("B", "cancelled", { created: 5, closed: 12 });
const moving = life("C", "accepted", { created: 8, accepted: 28 }, "Medical delivery");
const waiting = life("D", "pending", { created: 20 }, "Medical delivery");
const lives = [done, dropped, moving, waiting];

describe("replaying the past", () => {
  it("knows which status a request had at any moment", () => {
    const seen = [-1, 0, 9, 10, 29, 30].map((minute) => statusAt(done, at(minute)));
    expect(seen).toEqual([null, "pending", "pending", "accepted", "accepted", "completed"]);
    expect(statusAt(dropped, at(11))).toBe("pending");
    expect(statusAt(dropped, at(12))).toBe("cancelled");
  });

  it("counts only the requests that existed", () => {
    expect(countsAt(lives, at(6))).toEqual({ pending: 2, accepted: 0, completed: 0, cancelled: 0 });
    expect(countsAt(lives, at(31))).toEqual({ pending: 1, accepted: 1, completed: 1, cancelled: 1 });
  });

  it("samples open requests up to and including the last moment", () => {
    const series = openOverTime(lives, at(0), at(30), 3);
    expect(series).toEqual([
      { time: at(10), pending: 2, accepted: 1 },
      { time: at(20), pending: 2, accepted: 1 },
      { time: at(30), pending: 1, accepted: 1 },
    ]);
  });
});

it("knows when something last happened, whatever has yet to happen", () => {
  expect(lastChange(lives)).toBe(at(30));
  expect(lastChange([waiting])).toBe(at(20));
  expect(lastChange([])).toBe(0);
});

describe("groupBy", () => {
  const ids = (grouping: "status" | "time" | "service", minute: number) =>
    groupBy(grouping, lives, at(minute), at(31)).map(({ key, lives: group }) => [
      key,
      group.map(({ item }) => item.id).join(""),
    ]);

  it("keeps every status in place, empty or not", () => {
    expect(ids("status", 6)).toEqual([
      ["pending", "AB"],
      ["accepted", ""],
      ["completed", ""],
      ["cancelled", ""],
    ]);
  });

  it("stacks requests that still wait on top of the settled ones", () => {
    expect(ids("service", 31)).toEqual([
      ["Medical delivery", "CD"],
      ["Parcel courier", "AB"],
    ]);
  });

  it("puts each request in the slot it arrived in, with no gaps between slots", () => {
    const groups = groupBy("time", lives, at(31), at(31));
    expect(groups.map(({ start }) => start)).toEqual([at(0), at(10), at(20), at(30)]);
    expect(groups.map(({ lives: group }) => group.length)).toEqual([3, 0, 1, 0]);
  });
});

it("lists who has waited longest first", () => {
  const later = life("E", "pending", { created: 25 });
  expect(waitingLongest([later, ...lives]).map(({ item }) => item.id)).toEqual(["D", "E"]);
});

it("measures the wait of accepted requests by service, slowest service first", () => {
  const second = life("F", "accepted", { created: 0, accepted: 4 });
  expect(
    timeToAccept([...lives, second]).map(({ service, waits, median }) => [
      service,
      waits.length,
      median,
    ]),
  ).toEqual([
    ["Medical delivery", 1, 20],
    ["Parcel courier", 2, 7],
  ]);
});

it("looks only at the latest jobs, so an old backlog stops counting", () => {
  const slow = life("slow", "accepted", { created: 0, accepted: 60 });
  const quick = Array.from({ length: LATEST_JOBS }, (_, index) =>
    life(`quick-${index}`, "accepted", { created: 60 + index, accepted: 63 + index }),
  );
  const [group] = timeToAccept([...quick, slow]);
  expect(group.waits.map(({ minutes }) => minutes)).toEqual(Array(LATEST_JOBS).fill(3));
});

it("orders activity from newest to oldest and stops at the limit", () => {
  expect(recentActivity(lives, 3).map(({ key }) => key)).toEqual([
    "A-completed",
    "C-accepted",
    "D-pending",
  ]);
});

it("credits a provider with finished jobs only", () => {
  expect(providerRecords(lives)).toEqual(new Map([["PRV-01", { completed: 1, medianMinutes: 20 }]]));
});
