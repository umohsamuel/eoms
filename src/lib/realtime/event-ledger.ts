import type { LiveEvent } from "@/schemas/live-event";

type Versioned = { id: string; version: number };
export type EventVerdict = "applied" | "duplicate" | "outdated";

const REMEMBERED_EVENT_IDS = 1_000;

/**
 * Remembers the newest known version of every entity, whichever way it arrived.
 *
 * - `accept` decides whether a live event is news, a repeat, or older than what is known.
 * - `reconcile` does the same for API responses: a snapshot that was already on
 *   its way when a newer event landed must not roll the screen back.
 */
export class EventLedger {
  private seenEventIds = new Set<string>();
  private latest = new Map<string, { version: number; state: object }>();

  accept(event: LiveEvent): EventVerdict {
    if (this.seenEventIds.has(event.eventId)) return "duplicate";
    this.remember(event.eventId);

    const known = this.latest.get(event.entityId);
    if (known && event.sequence === known.version) return "duplicate";
    if (known && event.sequence < known.version) return "outdated";
    this.latest.set(event.entityId, { version: event.sequence, state: event.changes });
    return "applied";
  }

  reconcile<T extends Versioned>(entity: T): T {
    const known = this.latest.get(entity.id);
    if (known && known.version > entity.version) {
      return { ...entity, ...known.state, version: known.version };
    }
    this.latest.set(entity.id, { version: entity.version, state: entity });
    return entity;
  }

  reconcileAll<T extends Versioned>(entities: T[]): T[] {
    return entities.map((entity) => this.reconcile(entity));
  }

  private remember(eventId: string): void {
    this.seenEventIds.add(eventId);
    if (this.seenEventIds.size > REMEMBERED_EVENT_IDS) {
      // Sets iterate in insertion order, so the first entry is the oldest.
      const [oldest] = this.seenEventIds;
      this.seenEventIds.delete(oldest);
    }
  }
}
