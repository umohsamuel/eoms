import type { BoardItem, RequestStatus, RequestSummary } from "./contracts";

/** What the overview works out from the board. Pure, so it can replay any moment. */

const MINUTE = 60_000;
const MAX_TIME_GROUPS = 12;
const TIME_GROUP_MINUTES = [10, 20, 30, 60, 120, 240, 480];
/** Within a group, settled requests come first and the ones still waiting end up on top. */
const STACK_ORDER: RequestStatus[] = ["completed", "cancelled", "accepted", "pending"];

/** A request with its milestones as numbers. Ones that have not happened are at infinity. */
export type Life = { item: BoardItem; created: number; accepted: number; closed: number };

export function toLife(item: BoardItem): Life {
  return {
    item,
    created: Date.parse(item.createdAt),
    accepted: item.acceptedAt ? Date.parse(item.acceptedAt) : Infinity,
    closed: item.closedAt ? Date.parse(item.closedAt) : Infinity,
  };
}

/** The status a request had at a moment, or null if it had not been made yet. */
export function statusAt(life: Life, time: number): RequestStatus | null {
  if (time < life.created) return null;
  if (time >= life.closed) return life.item.status;
  return time >= life.accepted ? "accepted" : "pending";
}

/** When something last happened to any request. A clock that moves in steps can be behind it. */
export function lastChange(lives: Life[]): number {
  return Math.max(
    0,
    ...lives.flatMap(({ created, accepted, closed }) =>
      [created, accepted, closed].filter(Number.isFinite),
    ),
  );
}

export function countsAt(lives: Life[], time: number): RequestSummary {
  const counts: RequestSummary = { pending: 0, accepted: 0, completed: 0, cancelled: 0 };
  for (const life of lives) {
    const status = statusAt(life, time);
    if (status) counts[status] += 1;
  }
  return counts;
}

export type OpenCount = { time: number; pending: number; accepted: number };

/** Open requests at evenly spaced moments. The last one is `to`. */
export function openOverTime(
  lives: Life[],
  from: number,
  to: number,
  steps: number,
): OpenCount[] {
  return Array.from({ length: steps }, (_, index) => {
    const time = from + ((to - from) * (index + 1)) / steps;
    const { pending, accepted } = countsAt(lives, time);
    return { time, pending, accepted };
  });
}

export type Grouping = "status" | "time" | "service";
export type Group = { key: string; start?: number; lives: Life[] };

/** Splits the requests that existed at `time`. Groups stay in place even when they are empty. */
export function groupBy(
  grouping: Grouping,
  lives: Life[],
  time: number,
  now: number,
): Group[] {
  const existing = lives.filter((life) => life.created <= time);
  const byStack = (a: Life, b: Life) =>
    STACK_ORDER.indexOf(statusAt(a, time)!) - STACK_ORDER.indexOf(statusAt(b, time)!) ||
    a.created - b.created;

  if (grouping === "status") {
    return (["pending", "accepted", "completed", "cancelled"] as const).map((status) => ({
      key: status,
      lives: existing
        .filter((life) => statusAt(life, time) === status)
        .sort((a, b) => a.created - b.created),
    }));
  }

  if (grouping === "service") {
    return [...new Set(lives.map((life) => life.item.service))].sort().map((service) => ({
      key: service,
      lives: existing.filter((life) => life.item.service === service).sort(byStack),
    }));
  }

  const oldest = lives.reduce((least, life) => Math.min(least, life.created), now);
  const size = MINUTE * (TIME_GROUP_MINUTES.find(
    (minutes) => (now - oldest) / (minutes * MINUTE) <= MAX_TIME_GROUPS - 1,
  ) ?? TIME_GROUP_MINUTES.at(-1)!);
  const first = Math.floor(oldest / size);
  return Array.from({ length: Math.floor(now / size) - first + 1 }, (_, index) => {
    const start = (first + index) * size;
    return {
      key: String(start),
      start,
      lives: existing
        .filter((life) => life.created >= start && life.created < start + size)
        .sort(byStack),
    };
  });
}

export function waitingLongest(lives: Life[]): Life[] {
  return lives
    .filter((life) => life.item.status === "pending")
    .sort((a, b) => a.created - b.created);
}

/** Enough to show what is usual, few enough to show what is usual now. */
export const LATEST_JOBS = 16;

export type WaitGroup = { service: string; waits: { life: Life; minutes: number }[]; median: number };

/** How long the latest accepted requests of each service had waited, shortest wait first. */
export function timeToAccept(lives: Life[]): WaitGroup[] {
  const groups = new Map<string, WaitGroup["waits"]>();
  const latest = lives
    .filter(({ accepted }) => accepted !== Infinity)
    .sort((a, b) => b.accepted - a.accepted);
  for (const life of latest) {
    if (groups.get(life.item.service)?.length === LATEST_JOBS) continue;
    const waits = groups.get(life.item.service) ?? [];
    waits.push({ life, minutes: (life.accepted - life.created) / MINUTE });
    groups.set(life.item.service, waits);
  }
  return [...groups]
    .map(([service, waits]) => ({
      service,
      waits: waits.sort((a, b) => a.minutes - b.minutes),
      median: median(waits.map(({ minutes }) => minutes)),
    }))
    .sort((a, b) => b.median - a.median);
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export type Activity = { key: string; time: number; status: RequestStatus; item: BoardItem };

/** The latest things that happened to any request, newest first. */
export function recentActivity(lives: Life[], limit: number): Activity[] {
  return lives
    .flatMap(({ item, created, accepted, closed }) => [
      { time: created, status: "pending" as const, item },
      { time: accepted, status: "accepted" as const, item },
      { time: closed, status: item.status, item },
    ])
    .filter(({ time }) => time !== Infinity)
    .sort((a, b) => b.time - a.time)
    .slice(0, limit)
    .map((activity) => ({ ...activity, key: `${activity.item.id}-${activity.status}` }));
}

export type ProviderRecord = { completed: number; medianMinutes: number };

/** What each provider has finished, and how long a job usually takes them. */
export function providerRecords(lives: Life[]): Map<string, ProviderRecord> {
  const durations = new Map<string, number[]>();
  for (const { item, accepted, closed } of lives) {
    if (item.status !== "completed" || !item.provider) continue;
    const list = durations.get(item.provider.id) ?? [];
    list.push((closed - accepted) / MINUTE);
    durations.set(item.provider.id, list);
  }
  return new Map(
    [...durations].map(([id, minutes]) => [
      id,
      { completed: minutes.length, medianMinutes: median(minutes) },
    ]),
  );
}
