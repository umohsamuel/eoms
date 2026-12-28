import { defineConfig, devices } from "@playwright/test";

/**
 * The mock API keeps its state in memory and tests reset it, so each spec file
 * gets a server of its own. Files run side by side; tests within a file in order,
 * except the accessibility checks, which change nothing and all run at once.
 */
const SUITES = [
  { name: "requests", port: 3100 },
  { name: "live", port: 3101 },
  { name: "accessibility", port: 3102 },
];

export default defineConfig({
  testDir: "tests/e2e",
  workers: process.env.CI ? SUITES.length : 6,
  timeout: 30_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    // Set PLAYWRIGHT_CHANNEL=chrome to use an installed Chrome instead of downloading Chromium.
    channel: process.env.PLAYWRIGHT_CHANNEL,
    actionTimeout: 8_000,
    trace: "retain-on-failure",
  },
  projects: SUITES.map(({ name, port }) => ({
    name,
    testMatch: `${name}.spec.ts`,
    fullyParallel: name === "accessibility",
    use: { baseURL: `http://localhost:${port}` },
  })),
  webServer: SUITES.map(({ port }) => ({
    command: `npx next start -p ${port}`,
    url: `http://localhost:${port}/login`,
    reuseExistingServer: false,
    // The simulator only moves when a test tells it to.
    env: { SIMULATOR: "off", E2E_TEST_CONTROLS: "1", API_LATENCY_MS: "50" },
  })),
});
