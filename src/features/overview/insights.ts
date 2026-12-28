import { HOUR, MINUTE } from "@/constants/time";
import { median } from "@/lib/median";
import { countsAt, statusAt, type Life } from "@/lib/request-life";
import type { BoardItem, RequestStatus, RequestSummary } from "@/types/requests";

const MAX_SLOTS = 12;
const SLOT_MINUTES = [10, 20, 30, 60, 120, 240, 480];

/** How many jobs count as recent, so that an old backlog stops mattering. */
export const LATEST_JOBS = 16;

export type OpenCount = { time: number; pending: number; accepted: number };

export function openOverTime(lives: Life[], from: number, to: number, steps: number): OpenCount[] {
  return Array.from({ length: steps }, (_, index) => {
    const time = from + ((to - from) * (index + 1)) / steps;
    const { pending, accepted } = countsAt(lives, time);
    return { time, pending, accepted };
  });
}

export type ArrivalSlot = { start: number; end: number; counts: RequestSummary };

/** Requests by when they came in, with the status that each had at `time`. */
export function countsByArrival(lives: Life[], time: number, now: number): ArrivalSlot[] {
  const oldest = lives.reduce((least, { created }) => Math.min(least, created), now);
  const minutes = SLOT_MINUTES.find((size) => (now - oldest) / (size * MINUTE) <= MAX_SLOTS - 1);
  const size = (minutes ?? SLOT_MINUTES.at(-1)!) * MINUTE;
  const first = Math.floor(oldest / size);
  return Array.from({ length: Math.floor(now / size) - first + 1 }, (_, index) => {
    const start = (first + index) * size;
    const end = start + size;
    const arrived = lives.filter(({ created }) => created >= start && created < end);
    return { start, end, counts: countsAt(arrived, time) };
  });
}

export type ServiceCounts = { service: string; counts: RequestSummary };

export function countsByService(lives: Life[], time: number): ServiceCounts[] {
  const services = [...new Set(lives.map(({ item }) => item.service))].sort();
  return services.map((service) => ({
    service,
    counts: countsAt(
      lives.filter(({ item }) => item.service === service),
      time,
    ),
  }));
}

export function waitingLongest(lives: Life[], time = Infinity): Life[] {
  return lives
    .filter((life) => statusAt(life, time) === "pending")
    .sort((a, b) => a.created - b.created);
}

export function closedInLastHour(lives: Life[], status: RequestStatus, time: number): number {
  return lives.filter(
    ({ item, closed }) => item.status === status && closed <= time && closed > time - HOUR,
  ).length;
}

/** The usual wait before a courier takes a job, in minutes. `null` before the first one. */
export function usualWait(lives: Life[], time = Infinity): number | null {
  const latest = lives
    .filter(({ accepted }) => accepted !== Infinity && accepted <= time)
    .sort((a, b) => b.accepted - a.accepted)
    .slice(0, LATEST_JOBS);
  if (latest.length === 0) return null;
  return median(latest.map(({ accepted, created }) => (accepted - created) / MINUTE));
}

export type ServiceWait = { service: string; minutes: number };

/** The usual wait of each service, slowest first. */
export function waitByService(lives: Life[]): ServiceWait[] {
  return [...Map.groupBy(lives, ({ item }) => item.service)]
    .flatMap(([service, group]) => {
      const minutes = usualWait(group);
      return minutes === null ? [] : [{ service, minutes }];
    })
    .sort((a, b) => b.minutes - a.minutes);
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
