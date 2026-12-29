import { LOCATION_INTERVAL_MS } from "@/constants/live";
import { HOUR, MINUTE } from "@/constants/time";
import { Simulator } from "./simulator";
import { OperationsStore } from "./store";

/** The mock data starts over this often, so that a new copy of the server has little to replay. */
const LIFETIME_MS = 3 * HOUR;
/** After a longer pause, clients load the current state instead of every event they missed. */
const REPLAY_AT_MOST_MS = MINUTE;

/**
 * The mock data, moved along by the clock alone. Every copy of the server therefore has the
 * same requests, positions and sequence numbers, without talking to the others, and one that
 * the host had put to sleep catches up. Only cancellations stay on the copy that made them.
 */
export class World {
  readonly store: OperationsStore;
  readonly simulator: Simulator;
  private startedAt: number;
  private time: number;
  private jumps = 0;

  constructor(private readonly now: () => number = Date.now) {
    this.startedAt = this.time = this.latestStart();
    this.store = new OperationsStore(() => this.time);
    this.simulator = new Simulator(this.store);
    this.catchUp();
  }

  /** Changes whenever clients have to load everything again. */
  get generation(): number {
    return this.jumps;
  }

  catchUp(): void {
    const now = this.now();
    const startsOver = this.latestStart() > this.startedAt;
    if (startsOver || now - this.time > REPLAY_AT_MOST_MS) {
      this.jumps += 1;
      this.store.withoutEvents(() => this.advance(now, startsOver));
    } else {
      this.advance(now, false);
    }
  }

  private advance(now: number, startOver: boolean): void {
    if (startOver) {
      this.startedAt = this.time = this.latestStart();
      this.simulator.reset();
      this.store.reset();
    }
    while (this.time + LOCATION_INTERVAL_MS <= now) {
      this.time += LOCATION_INTERVAL_MS;
      this.simulator.tick();
    }
  }

  private latestStart(): number {
    const now = this.now();
    return now - (now % LIFETIME_MS);
  }
}
