import { SILENCE_LIMIT_MS } from "@/constants/live";
import { SECOND } from "@/constants/time";
import { liveEventSchema, type LiveEvent } from "@/schemas/live-event";
import type { EventVerdict } from "./event-ledger";

export type ConnectionStatus = "connecting" | "live" | "reconnecting" | "paused";

/** What became of the events that arrived. */
export type FeedCounts = Record<EventVerdict, number>;

export type ConnectionSnapshot = {
  status: ConnectionStatus;
  counts: FeedCounts;
  /** When something last changed on the server, by its own clock. */
  lastChangeAt: number | null;
  clockOffsetMs: number;
};

type Options = {
  createSource: () => EventSource;
  onEvent: (event: LiveEvent) => EventVerdict;
  onResync: () => void;
  /** Called when a stream fails. EventSource hides the HTTP status, so check the session. */
  onFailure: () => void;
  onSessionExpired: () => void;
};

export const INITIAL_SNAPSHOT: ConnectionSnapshot = {
  status: "connecting",
  counts: { applied: 0, duplicate: 0, outdated: 0 },
  lastChangeAt: null,
  clockOffsetMs: 0,
};

const FIRST_BACKOFF_MS = SECOND;
const MAX_BACKOFF_MS = 15 * SECOND;

export class LiveConnection {
  private snapshot = INITIAL_SNAPSHOT;
  private listeners = new Set<() => void>();
  private source: EventSource | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private silenceTimer: ReturnType<typeof setTimeout> | undefined;
  private attempt = 0;

  constructor(private readonly options: Options) {}

  getSnapshot = (): ConnectionSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  start = (): void => {
    this.close();
    this.attempt = 0;
    this.open("connecting");
  };

  stop = (): void => this.close();

  pause = (): void => {
    this.close();
    this.update({ status: "paused" });
  };

  retryNow = (): void => {
    if (this.snapshot.status === "reconnecting") this.start();
  };

  private open(status: ConnectionStatus): void {
    this.update({ status });
    const source = this.options.createSource();
    this.source = source;
    this.expectTraffic();

    source.addEventListener("hello", (message) => {
      this.attempt = 0;
      this.expectTraffic();
      this.update({ status: "live", ...readClock(message) });
      this.options.onResync();
    });
    source.addEventListener("heartbeat", (message) => {
      this.expectTraffic();
      this.update({ ...readClock(message) });
    });
    source.addEventListener("update", (message) => {
      this.expectTraffic();
      this.receive(message);
    });
    source.addEventListener("session_expired", () => {
      this.close();
      this.options.onSessionExpired();
    });
    source.onerror = () => this.fail();
  }

  private receive(message: MessageEvent): void {
    const event = liveEventSchema.safeParse(parseJson(message.data));
    if (!event.success) return;
    const verdict = this.options.onEvent(event.data);
    const { counts, lastChangeAt } = this.snapshot;
    this.update({
      counts: { ...counts, [verdict]: counts[verdict] + 1 },
      lastChangeAt: verdict === "applied" ? Date.parse(event.data.occurredAt) : lastChangeAt,
    });
  }

  /** Backoff is handled here rather than by EventSource, which gives up on HTTP errors. */
  private fail(): void {
    this.close();
    this.update({ status: "reconnecting" });
    const delay = Math.min(FIRST_BACKOFF_MS * 2 ** this.attempt, MAX_BACKOFF_MS);
    this.attempt += 1;
    // Jitter stops every open dashboard from reconnecting at the same moment.
    this.retryTimer = setTimeout(
      () => this.open("reconnecting"),
      delay * (0.75 + Math.random() * 0.25),
    );
    this.options.onFailure();
  }

  private expectTraffic(): void {
    clearTimeout(this.silenceTimer);
    this.silenceTimer = setTimeout(() => this.fail(), SILENCE_LIMIT_MS);
  }

  private close(): void {
    clearTimeout(this.retryTimer);
    clearTimeout(this.silenceTimer);
    this.source?.close();
    this.source = null;
  }

  private update(changes: Partial<ConnectionSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...changes };
    for (const listener of this.listeners) listener();
  }
}

function parseJson(text: unknown): unknown {
  try {
    return JSON.parse(String(text));
  } catch {
    return null;
  }
}

function readClock(message: Event): Pick<ConnectionSnapshot, "clockOffsetMs"> | undefined {
  const data = parseJson((message as MessageEvent).data) as { serverTime?: string } | null;
  const serverTime = Date.parse(data?.serverTime ?? "");
  return Number.isNaN(serverTime) ? undefined : { clockOffsetMs: serverTime - Date.now() };
}
