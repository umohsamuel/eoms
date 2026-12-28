import { liveEventSchema, type LiveEvent } from "../contracts";
import type { EventVerdict } from "./event-ledger";

export type ConnectionStatus = "connecting" | "live" | "reconnecting" | "paused";

export type ConnectionSnapshot = {
  status: ConnectionStatus;
  applied: number;
  duplicates: number;
  outdated: number;
  /** Server clock minus this device's clock, so location age is right on a skewed device. */
  clockOffsetMs: number;
};

type Options = {
  createSource: () => EventSource;
  /** Decides what to do with a valid event and applies it if it is news. */
  onEvent: (event: LiveEvent) => EventVerdict;
  /** Called each time a stream opens: anything could have been missed before it did. */
  onResync: () => void;
  /** Called when a stream fails. EventSource hides the HTTP status, so check the session. */
  onFailure: () => void;
  onSessionExpired: () => void;
};

export const INITIAL_SNAPSHOT: ConnectionSnapshot = {
  status: "connecting",
  applied: 0,
  duplicates: 0,
  outdated: 0,
  clockOffsetMs: 0,
};

/** The server sends a heartbeat every 5 s; three missed ones mean the link is dead. */
export const SILENCE_LIMIT_MS = 15_000;
const MAX_BACKOFF_MS = 15_000;

/** Owns one event stream: its lifecycle, backoff, dead-link detection and counters. */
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

  /** Skips the remaining backoff, for example when the browser comes back online. */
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
    if (verdict === "applied") this.update({ applied: this.snapshot.applied + 1 });
    if (verdict === "duplicate") this.update({ duplicates: this.snapshot.duplicates + 1 });
    if (verdict === "outdated") this.update({ outdated: this.snapshot.outdated + 1 });
  }

  /** Backoff is handled here rather than by EventSource, which gives up on HTTP errors. */
  private fail(): void {
    this.close();
    this.update({ status: "reconnecting" });
    const delay = Math.min(1_000 * 2 ** this.attempt, MAX_BACKOFF_MS);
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
