import { MINUTE } from "@/constants/time";
import type { BoardItem, RequestStatus } from "@/types/requests";
import { median } from "./median";
import { countsAt, statusAt, type Life } from "./request-life";

export * from "./request-life";

const MAX_TIME_GROUPS = 12;
const TIME_GROUP_MINUTES = [10, 20, 30, 60, 120, 240, 480];
const STACK_ORDER: RequestStatus[] = ["completed", "cancelled", "accepted", "pending"];

export type OpenCount = { time: number; pending: number; accepted: number };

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

export const LATEST_JOBS = 16;

export type WaitGroup = { service: string; waits: { life: Life; minutes: number }[]; median: number };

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

export type Activity = { key: string; time: number; status: RequestStatus; item: BoardItem };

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
