import "server-only";
import { LOCATION_INTERVAL_MS } from "@/constants/live";
import { env } from "./env";
import { Sessions } from "./sessions";
import { Simulator } from "./simulator";
import { OperationsStore } from "./store";
import { World } from "./world";

type Runtime = {
  store: OperationsStore;
  sessions: Sessions;
  simulator: Simulator;
  /** Missing while the simulator is off. */
  world?: World;
};

const globalForRuntime = globalThis as typeof globalThis & { __opsRuntime?: Runtime };

/**
 * One set of mock data and sessions per Node process. They live on globalThis because
 * Next.js bundles routes separately and reloads modules in development; module-level state
 * would be duplicated or lost.
 */
export function getRuntime(): Runtime {
  const runtime = (globalForRuntime.__opsRuntime ??= createRuntime());
  // The timer stands still while the host has put this process to sleep.
  runtime.world?.catchUp();
  return runtime;
}

function createRuntime(): Runtime {
  const sessions = new Sessions();
  if (!env.simulatorEnabled) {
    const store = new OperationsStore();
    return { store, sessions, simulator: new Simulator(store) };
  }
  const world = new World();
  setInterval(() => world.catchUp(), LOCATION_INTERVAL_MS).unref();
  return { store: world.store, sessions, simulator: world.simulator, world };
}
