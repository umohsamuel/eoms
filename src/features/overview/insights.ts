import { ROLE_LABELS } from "@/constants/roles";
import { HOUR, MINUTE } from "@/constants/time";
import { median, quantile } from "@/lib/quantile";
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

/** The minutes that the latest jobs waited for a provider. */
function latestWaits(lives: Life[], time: number): number[] {
  return lives
    .filter(({ accepted }) => accepted !== Infinity && accepted <= time)
    .sort((a, b) => b.accepted - a.accepted)
    .slice(0, LATEST_JOBS)
    .map(({ accepted, created }) => (accepted - created) / MINUTE);
}

/** The usual wait before a provider accepts, in minutes. `null` before the first one. */
export function usualWait(lives: Life[], time = Infinity): number | null {
  const waits = latestWaits(lives, time);
  return waits.length === 0 ? null : median(waits);
}

/** In minutes. Half of all waits lie between `low` and `high`. */
export type ServiceWait = { service: string; usual: number; low: number; high: number };

/** How long each service waits for a provider, slowest first. */
export function waitByService(lives: Life[]): ServiceWait[] {
  return [...Map.groupBy(lives, ({ item }) => item.service)]
    .map(([service, group]) => ({ service, waits: latestWaits(group, Infinity) }))
    .filter(({ waits }) => waits.length > 0)
    .map(({ service, waits }) => ({
      service,
      usual: median(waits),
      low: quantile(waits, 0.25),
      high: quantile(waits, 0.75),
    }))
    .sort((a, b) => b.usual - a.usual);
}

export type Change = {
  key: string;
  time: number;
  /** The status that the request got. */
  status: RequestStatus;
  item: BoardItem;
  who: string;
  role: string;
  /** How long the request had its status from before, in milliseconds. */
  after: number;
};

/** Every change of every request, newest first. */
export function auditTrail(lives: Life[]): Change[] {
  return lives.flatMap(changesOf).sort((a, b) => b.time - a.time);
}

function changesOf({ item, created, accepted, closed }: Life): Change[] {
  const { id, status, provider, customer, cancelledBy } = item;
  const change = (status: RequestStatus, time: number, after: number, who: string, role: string) => ({
    key: `${id}-${status}`,
    time,
    status,
    item,
    who,
    role,
    after,
  });
  const changes = [change("pending", created, 0, customer, "Customer")];
  const byProvider = provider?.name ?? "Unknown";
  if (accepted !== Infinity) {
    changes.push(change("accepted", accepted, accepted - created, byProvider, "Provider"));
  }
  if (status === "completed") {
    changes.push(change(status, closed, closed - accepted, byProvider, "Provider"));
  }
  if (status === "cancelled") {
    changes.push(change(status, closed, closed - created, cancelledBy ?? "Unknown", ROLE_LABELS.admin));
  }
  return changes;
}
