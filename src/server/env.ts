import "server-only";

const DEFAULT_SESSION_TTL_SECONDS = 30 * 60;
const DEFAULT_LATENCY_MS = 250;

/** Every setting of the server. All of them are optional: see `.env.example`. */
export const env = {
  get sessionTtlSeconds() {
    return numberOr(DEFAULT_SESSION_TTL_SECONDS, process.env.SESSION_TTL_SECONDS, 1);
  },
  get latencyMs() {
    return numberOr(DEFAULT_LATENCY_MS, process.env.API_LATENCY_MS, 0);
  },
  get simulatorEnabled() {
    return process.env.SIMULATOR !== "off";
  },
  get testControlsEnabled() {
    return process.env.E2E_TEST_CONTROLS === "1";
  },
};

function numberOr(fallback: number, value: string | undefined, least: number): number {
  const number = Number(value || NaN);
  return number >= least && number !== Infinity ? number : fallback;
}
