import type { BoardItem, RequestStatus, RequestSummary } from "@/types/requests";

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

export function statusAt(life: Life, time: number): RequestStatus | null {
  if (time < life.created) return null;
  if (time >= life.closed) return life.item.status;
  return time >= life.accepted ? "accepted" : "pending";
}

export function countsAt(lives: Life[], time: number): RequestSummary {
  const counts: RequestSummary = { pending: 0, accepted: 0, completed: 0, cancelled: 0 };
  for (const life of lives) {
    const status = statusAt(life, time);
    if (status) counts[status] += 1;
  }
  return counts;
}

export function lastChange(lives: Life[]): number {
  return Math.max(
    0,
    ...lives.flatMap(({ created, accepted, closed }) =>
      [created, accepted, closed].filter(Number.isFinite),
    ),
  );
}
