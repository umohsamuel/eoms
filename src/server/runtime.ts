import "server-only";
import { env } from "./env";
import { SessionStore } from "./sessions";
import { Simulator } from "./simulator";
import { OperationsStore } from "./store";

type Runtime = { store: OperationsStore; sessions: SessionStore; simulator: Simulator };

const globalForRuntime = globalThis as typeof globalThis & { __opsRuntime?: Runtime };

/**
 * One store, session table and simulator per Node process. They live on
 * globalThis because Next.js bundles routes separately and reloads modules in
 * development; module-level state would be duplicated or lost.
 */
export function getRuntime(): Runtime {
  if (!globalForRuntime.__opsRuntime) {
    const store = new OperationsStore();
    const simulator = new Simulator(store);
    if (env.simulatorEnabled) simulator.start();
    globalForRuntime.__opsRuntime = { store, sessions: new SessionStore(), simulator };
  }
  return globalForRuntime.__opsRuntime;
}
